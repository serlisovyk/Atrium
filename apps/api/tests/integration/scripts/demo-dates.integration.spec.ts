import { randomUUID } from 'node:crypto'
import { afterAll, beforeAll, beforeEach, describe, expect, test } from 'vitest'
import type { PrismaService } from '@common/prisma'
import { DemoDatesRepository } from '@scripts/demo'
import { closeDemoApps, createDemoApp } from '../../support/demo-app'

const EMAIL_DOMAIN = '@demo-dates.test'

const DEMO_SLUG = 'demo-dates-spec'

const OTHER_SLUG = 'dates-spec-other'

const REAL_START = new Date('2026-10-01T10:00:00.000Z')

const REAL_END = new Date('2026-10-01T10:01:00.000Z')

const VIRTUAL = new Date('2026-08-01T09:00:00.000Z')

const INSIDE = new Date('2026-10-01T10:00:30.000Z')

const SHIFTED = new Date('2026-08-01T09:00:30.000Z')

const OUTSIDE = new Date('2026-10-01T10:05:00.000Z')

const WINDOWS = [{ start: REAL_START, end: REAL_END, virtual: VIRTUAL }]

let prisma: PrismaService

let repository: DemoDatesRepository

interface ReplicationSetting {
  role: string
}

interface Rows {
  workspaceId: string
  projectId: string
  taskId: string
  auditId: string
}

async function createUser() {
  return prisma.db.user.create({
    data: {
      email: `${randomUUID()}${EMAIL_DOMAIN}`,
      name: 'Dates',
      passwordHash: 'x',
    },
  })
}

async function createRows(slug: string, at: Date): Promise<Rows> {
  const user = await createUser()

  const workspace = await prisma.db.workspace.create({
    data: {
      name: slug,
      slug,
      memberships: { create: { userId: user.id, role: 'owner' } },
    },
  })

  const project = await prisma.db.project.create({
    data: {
      workspaceId: workspace.id,
      name: 'Dates',
      key: 'DT',
      createdAt: at,
      updatedAt: at,
      archivedAt: at,
    },
  })

  const status = await prisma.db.status.create({
    data: {
      projectId: project.id,
      name: 'Done',
      color: 'green',
      category: 'done',
      rank: 'a',
      createdAt: at,
    },
  })

  const task = await prisma.db.task.create({
    data: {
      projectId: project.id,
      number: 1,
      title: 'Task',
      statusId: status.id,
      creatorId: user.id,
      rank: 'a',
      createdAt: at,
      updatedAt: at,
      closedAt: at,
    },
  })

  await prisma.db.taskEvent.create({
    data: { taskId: task.id, actorId: user.id, type: 'created', createdAt: at },
  })

  await prisma.db.taskComment.create({
    data: {
      taskId: task.id,
      authorId: user.id,
      body: 'x',
      createdAt: at,
      editedAt: at,
    },
  })

  await prisma.db.timeEntry.create({
    data: {
      taskId: task.id,
      authorId: user.id,
      date: at,
      minutes: 30,
      createdAt: at,
      updatedAt: at,
    },
  })

  await prisma.db.sprint.create({
    data: {
      projectId: project.id,
      number: 1,
      name: 'S',
      createdAt: at,
      updatedAt: at,
    },
  })

  const audit = await prisma.db.auditEvent.create({
    data: {
      type: 'project_created',
      actorId: user.id,
      workspaceId: workspace.id,
      createdAt: at,
    },
  })

  return {
    workspaceId: workspace.id,
    projectId: project.id,
    taskId: task.id,
    auditId: audit.id,
  }
}

async function readDates(rows: Rows) {
  const project = await prisma.db.project.findUniqueOrThrow({
    where: { id: rows.projectId },
  })

  const task = await prisma.db.task.findUniqueOrThrow({ where: { id: rows.taskId } })

  const event = await prisma.db.taskEvent.findFirstOrThrow({
    where: { taskId: rows.taskId },
  })

  const comment = await prisma.db.taskComment.findFirstOrThrow({
    where: { taskId: rows.taskId },
  })

  const entry = await prisma.db.timeEntry.findFirstOrThrow({
    where: { taskId: rows.taskId },
  })

  const sprint = await prisma.db.sprint.findFirstOrThrow({
    where: { projectId: rows.projectId },
  })

  const status = await prisma.db.status.findFirstOrThrow({
    where: { projectId: rows.projectId },
  })

  const audit = await prisma.db.auditEvent.findUniqueOrThrow({
    where: { id: rows.auditId },
  })

  return [
    project.createdAt,
    project.updatedAt,
    project.archivedAt,
    status.createdAt,
    task.createdAt,
    task.updatedAt,
    task.closedAt,
    event.createdAt,
    comment.createdAt,
    comment.editedAt,
    entry.createdAt,
    entry.updatedAt,
    sprint.createdAt,
    audit.createdAt,
  ].map((date) => date?.toISOString())
}

async function cleanUp() {
  await prisma.db.workspace.deleteMany({
    where: { slug: { in: [DEMO_SLUG, OTHER_SLUG] } },
  })
  await prisma.db.user.deleteMany({ where: { email: { endsWith: EMAIL_DOMAIN } } })
}

beforeAll(async () => {
  const demo = await createDemoApp()

  prisma = demo.prisma

  repository = new DemoDatesRepository(prisma)
})

beforeEach(() => cleanUp())

afterAll(async () => {
  await cleanUp()

  await closeDemoApps()
})

describe('DemoDatesRepository', () => {
  test('moves every date of a demo workspace inside a window to its virtual moment, the audit log included', async () => {
    const rows = await createRows(DEMO_SLUG, INSIDE)

    await repository.shiftWindowsToPast([rows.workspaceId], WINDOWS)

    const shifted = SHIFTED.toISOString()

    expect(await readDates(rows)).toEqual(Array(14).fill(shifted))
  })

  test('leaves the rows of other workspaces and the dates outside a window', async () => {
    const demo = await createRows(DEMO_SLUG, INSIDE)

    const other = await createRows(OTHER_SLUG, INSIDE)

    const outside = await prisma.db.project.create({
      data: {
        workspaceId: demo.workspaceId,
        name: 'Late',
        key: 'LT',
        createdAt: OUTSIDE,
      },
    })

    await repository.shiftWindowsToPast([demo.workspaceId], WINDOWS)

    expect(await readDates(other)).toEqual(Array(14).fill(INSIDE.toISOString()))

    const late = await prisma.db.project.findUniqueOrThrow({
      where: { id: outside.id },
    })

    expect(late.createdAt).toEqual(OUTSIDE)
  })

  test('keeps the audit log append-only after the shift', async () => {
    const rows = await createRows(DEMO_SLUG, INSIDE)

    await repository.shiftWindowsToPast([rows.workspaceId], WINDOWS)

    const settings = await prisma.db.$queryRaw<ReplicationSetting[]>`
      SELECT current_setting('session_replication_role') AS role`

    expect(settings[0]?.role).toBe('origin')
    await expect(
      prisma.db.auditEvent.update({
        where: { id: rows.auditId },
        data: { createdAt: new Date() },
      }),
    ).rejects.toThrow()
  })

  test('moves the start of a running timer into the past', async () => {
    const rows = await createRows(DEMO_SLUG, INSIDE)

    const user = await prisma.db.user.findFirstOrThrow({
      where: { memberships: { some: { workspaceId: rows.workspaceId } } },
    })

    const startedAt = new Date()

    await prisma.db.taskTimer.create({
      data: { userId: user.id, taskId: rows.taskId, date: startedAt, startedAt },
    })

    await repository.shiftTimerBack(user.id, 45)

    const timer = await prisma.db.taskTimer.findUniqueOrThrow({
      where: { userId: user.id },
    })

    expect(startedAt.getTime() - timer.startedAt.getTime()).toBe(45 * 60 * 1000)
  })
})
