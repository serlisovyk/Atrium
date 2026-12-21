import type { INestApplication } from '@nestjs/common'
import { afterAll, beforeAll, describe, expect, test } from 'vitest'
import {
  NOTIFICATION_TYPE,
  STATUS_CATEGORY,
  WORKSPACE_ROLE,
  type NotificationType,
} from '@atrium/shared'
import { NotificationRemindersService } from '@modules/activity/notifications/reminders'
import type { PrismaService } from '@common/prisma'
import { addDays, toDateOnly } from '@shared/utils'
import { createIntegrationApp } from '@tests/support/app/create-integration-app'
import { PROJECT_KEY } from '@tests/support/constants'
import { turnOff } from '@tests/support/domain/notification-preferences'
import { listAs } from '@tests/support/domain/notifications'
import type { ApiClient } from '@tests/support/http/api-client'
import { createIntegrationHelpers } from '@tests/support/integration/helpers'
import { createProject, createTask } from '@tests/support/integration/tracker'
import type { Session, Team } from '@tests/support/integration/types'

const { TASK_DUE_SOON, TASK_OVERDUE } = NOTIFICATION_TYPE

const EMAIL_DOMAIN = '@deadline-reminders-integration.test'

const NOW = new Date()

const TODAY = toDateOnly(NOW)

let app: INestApplication
let prisma: PrismaService
let api: ApiClient
let reminders: NotificationRemindersService

const { createTeam, addMember, registerUser, deleteTestData } =
  createIntegrationHelpers(
    () => api,
    () => prisma,
    EMAIL_DOMAIN,
  )

async function createScene() {
  const team = await createTeam('Team')

  const project = await createProject(api, team)

  return {
    team,
    project,
    bob: await addMember(team, WORKSPACE_ROLE.MEMBER),
    carol: await addMember(team, WORKSPACE_ROLE.MEMBER),
    stranger: await registerUser(),
  }
}

function createDueTask(
  team: Team,
  assignee: Session | null,
  dueDate: string | null,
  key = PROJECT_KEY,
) {
  return createTask(
    api,
    team,
    team.owner,
    { assigneeId: assignee?.id ?? null, dueDate },
    key,
  )
}

async function ofType(session: Session, type: NotificationType) {
  const { items } = await listAs(api, session)

  return items.filter((item) => item.type === type)
}

async function moveToDone(projectId: string, taskId: string) {
  const status = await prisma.db.status.findFirstOrThrow({
    where: { projectId, category: STATUS_CATEGORY.DONE },
  })

  await prisma.db.task.update({
    where: { id: taskId },
    data: { statusId: status.id },
  })
}

beforeAll(async () => {
  ;({ app, prisma, api } = await createIntegrationApp())

  reminders = app.get(NotificationRemindersService, { strict: false })
})

afterAll(async () => {
  await deleteTestData()
  await app.close()
})

describe('remindDueSoon', () => {
  test('tells the assignee that the due date is tomorrow, once, and nobody else', async () => {
    const { team, bob, carol, stranger } = await createScene()

    const task = await createDueTask(team, bob, addDays(TODAY, 1))

    await reminders.remindDueSoon(NOW)
    await reminders.remindDueSoon(NOW)

    const [reminder, ...rest] = await ofType(bob, TASK_DUE_SOON)

    expect(rest).toEqual([])
    expect(reminder?.task?.id).toBe(task.id)
    expect(reminder?.actor).toBeNull()
    expect(reminder?.data).toMatchObject({ dueDate: addDays(TODAY, 1) })
    expect(await ofType(carol, TASK_DUE_SOON)).toEqual([])
    expect(await ofType(stranger, TASK_DUE_SOON)).toEqual([])
    expect(await ofType(bob, TASK_OVERDUE)).toEqual([])
  })

  test('does not touch updatedAt of the task', async () => {
    const { team, bob } = await createScene()

    const task = await createDueTask(team, bob, addDays(TODAY, 1))

    const before = await prisma.db.task.findUniqueOrThrow({ where: { id: task.id } })

    await reminders.remindDueSoon(NOW)

    const after = await prisma.db.task.findUniqueOrThrow({ where: { id: task.id } })

    expect(after.dueSoonRemindedFor?.toISOString()).toBe(
      before.dueDate?.toISOString(),
    )
    expect(after.updatedAt).toEqual(before.updatedAt)
  })

  test('a new due date gives a new reminder when its day comes', async () => {
    const { team, bob } = await createScene()

    const task = await createDueTask(team, bob, addDays(TODAY, 1))

    await reminders.remindDueSoon(NOW)

    await prisma.db.task.update({
      where: { id: task.id },
      data: { dueDate: new Date(addDays(TODAY, 2)) },
    })

    await reminders.remindDueSoon(NOW)

    expect(await ofType(bob, TASK_DUE_SOON)).toHaveLength(1)

    await reminders.remindDueSoon(new Date(Date.parse(addDays(TODAY, 1))))

    const sent = await ofType(bob, TASK_DUE_SOON)

    expect(sent).toHaveLength(2)
    expect(sent.map(({ data }) => data.dueDate).toSorted()).toEqual([
      addDays(TODAY, 1),
      addDays(TODAY, 2),
    ])
  })

  test('leaves a task without an assignee, with another day or with no due date', async () => {
    const { team, bob } = await createScene()

    await createDueTask(team, null, addDays(TODAY, 1))
    await createDueTask(team, bob, addDays(TODAY, 3))
    await createDueTask(team, bob, null)

    await reminders.remindDueSoon(NOW)

    expect(await ofType(bob, TASK_DUE_SOON)).toEqual([])
  })

  test('leaves a task in the done category, in the trash and in an archived project', async () => {
    const { team, project, bob } = await createScene()

    const done = await createDueTask(team, bob, addDays(TODAY, 1))

    const trashed = await createDueTask(team, bob, addDays(TODAY, 1))

    await moveToDone(project.id, done.id)
    await prisma.db.task.update({
      where: { id: trashed.id },
      data: { deletedAt: new Date() },
    })

    const other = await createProject(api, team, 'OLD')

    await createDueTask(team, bob, addDays(TODAY, 1), 'OLD')
    await prisma.db.project.update({
      where: { id: other.id },
      data: { archivedAt: new Date() },
    })

    await reminders.remindDueSoon(NOW)

    expect(await ofType(bob, TASK_DUE_SOON)).toEqual([])
  })

  test('leaves an assignee who lost access to the project', async () => {
    const { team, bob, carol } = await createScene()

    await createDueTask(team, bob, addDays(TODAY, 1))
    await createDueTask(team, carol, addDays(TODAY, 1))

    await prisma.db.membership.deleteMany({
      where: { userId: bob.id, workspaceId: team.id },
    })

    await reminders.remindDueSoon(NOW)

    expect(await ofType(bob, TASK_DUE_SOON)).toEqual([])
    expect(await ofType(carol, TASK_DUE_SOON)).toHaveLength(1)
  })

  test('leaves who turned the type off, and does not remind them later either', async () => {
    const { team, bob, carol } = await createScene()

    await createDueTask(team, bob, addDays(TODAY, 1))
    await createDueTask(team, carol, addDays(TODAY, 1))

    await turnOff(api, bob, TASK_DUE_SOON)

    await reminders.remindDueSoon(NOW)

    expect(await ofType(bob, TASK_DUE_SOON)).toEqual([])
    expect(await ofType(carol, TASK_DUE_SOON)).toHaveLength(1)
    expect(await ofType(bob, TASK_OVERDUE)).toEqual([])
  })
})

describe('remindOverdue', () => {
  test('tells the assignee once that the due date has passed', async () => {
    const { team, bob, carol } = await createScene()

    const task = await createDueTask(team, bob, addDays(TODAY, -1))

    await createDueTask(team, carol, TODAY)

    await reminders.remindOverdue(NOW)
    await reminders.remindOverdue(NOW)

    const [reminder, ...rest] = await ofType(bob, TASK_OVERDUE)

    expect(rest).toEqual([])
    expect(reminder?.task?.id).toBe(task.id)
    expect(reminder?.data).toMatchObject({ dueDate: addDays(TODAY, -1) })
    expect(await ofType(carol, TASK_OVERDUE)).toEqual([])
  })

  test('a new passed due date gives a new notification, not a counter on the old one', async () => {
    const { team, bob } = await createScene()

    const task = await createDueTask(team, bob, addDays(TODAY, -3))

    await reminders.remindOverdue(NOW)

    await prisma.db.task.update({
      where: { id: task.id },
      data: { dueDate: new Date(addDays(TODAY, -1)) },
    })

    await reminders.remindOverdue(NOW)

    expect(await ofType(bob, TASK_OVERDUE)).toHaveLength(2)
  })

  test('leaves a task in the done category', async () => {
    const { team, project, bob } = await createScene()

    const task = await createDueTask(team, bob, addDays(TODAY, -2))

    await moveToDone(project.id, task.id)

    await reminders.remindOverdue(NOW)

    expect(await ofType(bob, TASK_OVERDUE)).toEqual([])
  })

  test('counts the notifications it created', async () => {
    const { team, bob, carol } = await createScene()

    await createDueTask(team, bob, addDays(TODAY, -1))
    await createDueTask(team, carol, addDays(TODAY, -1))

    expect(await reminders.remindOverdue(NOW)).toBeGreaterThanOrEqual(2)
  })
})
