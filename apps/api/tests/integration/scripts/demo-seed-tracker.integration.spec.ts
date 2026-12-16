import type { TestingModule } from '@nestjs/testing'
import { afterAll, beforeAll, describe, expect, test } from 'vitest'
import {
  AUDIT_EVENT_TYPE,
  boardQuerySchema,
  SPRINT_STATE,
  STATUS_CATEGORY,
  TASK_EVENT_TYPE,
  TASK_LINK_TYPE,
} from '@atrium/shared'
import { SprintChartsService } from '@modules/tracker/sprints/charts'
import { BoardService } from '@modules/tracker/tasks/board'
import { WorkspaceAccessService } from '@modules/workspaces/access'
import type { PrismaService } from '@common/prisma'
import { MS_PER_DAY, MS_PER_MINUTE } from '@shared/constants'
import { formatDemoReport, runDemoSeed } from '@scripts/demo'
import {
  closeDemoApps,
  createDemoApp,
  deleteDemoData,
  DEMO_EMAIL_DOMAIN,
} from '../../support/demo-app'

const STUDIO_SLUG = 'demo-zerno'

const DIPLOMA_SLUG = 'demo-diploma'

const TASK_COUNTS = [
  [STUDIO_SLUG, 'WEB', 68],
  [STUDIO_SLUG, 'APP', 27],
  [STUDIO_SLUG, 'THS', 6],
  [STUDIO_SLUG, 'PROMO', 2],
  [DIPLOMA_SLUG, 'LIT', 8],
] as const

const SEED_TIMEOUT_MS = 180_000

const SAVED_TASKS = 4

const SAVED_PROJECTS = 3

const SAVED_COUNT = SAVED_TASKS + SAVED_PROJECTS

const BOARD_CLOSED_DAYS = 14

const TITLE_LIMIT = 200

const LONG_TITLE_LENGTH = 150

const THESIS_STATUSES = ['Ідеї', 'Заплановано', 'Пишу', 'У керівника', 'Здано']

let app: TestingModule

let prisma: PrismaService

let report: string

function listTasks(prisma: PrismaService, workspaceSlug: string, key: string) {
  return prisma.db.task.findMany({
    where: { project: { key, workspace: { slug: workspaceSlug } } },
    include: { events: true, status: true },
    orderBy: { number: 'asc' },
  })
}

beforeAll(async () => {
  const demo = await createDemoApp()

  app = demo.app

  prisma = demo.prisma

  await deleteDemoData(prisma)

  const result = await runDemoSeed(app, { isReset: false })

  report = formatDemoReport(result)
}, SEED_TIMEOUT_MS)

afterAll(async () => {
  await deleteDemoData(prisma)

  await closeDemoApps()
})

describe('the demo seed, tracker', () => {
  test('creates the projects of both workspaces with the tasks of the story', async () => {
    for (const [slug, key, count] of TASK_COUNTS) {
      expect(await listTasks(prisma, slug, key)).toHaveLength(count)
    }

    const projects = await prisma.db.project.findMany({
      where: { workspace: { slug: STUDIO_SLUG } },
      select: { key: true, archivedAt: true, sprintsEnabled: true },
    })

    expect(projects.map(({ key }) => key).toSorted()).toEqual([
      'APP',
      'PROMO',
      'THS',
      'WEB',
    ])
    expect(projects.find(({ key }) => key === 'PROMO')?.archivedAt).not.toBeNull()
    expect(projects.find(({ key }) => key === 'APP')?.sprintsEnabled).toBe(true)
    expect(projects.find(({ key }) => key === 'WEB')?.sprintsEnabled).toBe(false)
  })

  test('leaves a deleted project only in the audit log', async () => {
    const workspace = await prisma.db.workspace.findUniqueOrThrow({
      where: { slug: STUDIO_SLUG },
    })

    const events = await prisma.db.auditEvent.findMany({
      where: { workspaceId: workspace.id, type: AUDIT_EVENT_TYPE.PROJECT_DELETED },
    })

    expect(events).toHaveLength(1)
    expect(events[0]?.details).toMatchObject({ key: 'OLD' })
    expect(
      await prisma.db.project.count({
        where: { workspaceId: workspace.id, key: 'OLD' },
      }),
    ).toBe(0)
  })

  test('numbers the tasks in a row and ranks them in the order of creation', async () => {
    for (const [slug, key, count] of TASK_COUNTS) {
      const tasks = await listTasks(prisma, slug, key)

      expect(tasks.map(({ number }) => number)).toEqual(
        Array.from({ length: count }, (_, index) => index + 1),
      )

      const ranks = tasks.map(({ rank }) => rank)

      expect(ranks).toEqual(ranks.toSorted())
      expect(new Set(ranks).size).toBe(count)
    }
  })

  test('gives every task a creation event, and keeps its history in order', async () => {
    for (const [slug, key] of TASK_COUNTS) {
      for (const task of await listTasks(prisma, slug, key)) {
        const created = task.events.filter(
          ({ type }) => type === TASK_EVENT_TYPE.CREATED,
        )

        expect(created).toHaveLength(1)

        for (const event of task.events) {
          expect(event.createdAt.getTime()).toBeGreaterThanOrEqual(
            created[0]?.createdAt.getTime() ?? 0,
          )
        }

        expect(task.createdAt.getTime()).toBeLessThanOrEqual(
          created[0]?.createdAt.getTime() ?? 0,
        )

        if (task.closedAt) {
          expect(task.closedAt.getTime()).toBeGreaterThanOrEqual(
            task.createdAt.getTime(),
          )
        }
      }
    }
  })

  test('puts the history in the past, the audit log of the workspaces included', async () => {
    const tasks = await listTasks(prisma, STUDIO_SLUG, 'WEB')

    expect(tasks[0]?.createdAt.getTime()).toBeLessThan(Date.now() - 30 * MS_PER_DAY)

    const workspace = await prisma.db.workspace.findUniqueOrThrow({
      where: { slug: STUDIO_SLUG },
    })

    const projectEvents = await prisma.db.auditEvent.findMany({
      where: { workspaceId: workspace.id, type: AUDIT_EVENT_TYPE.PROJECT_CREATED },
    })

    expect(projectEvents).toHaveLength(4 + 1)
    expect(
      projectEvents.every(
        ({ createdAt }) => createdAt.getTime() < Date.now() - 7 * MS_PER_DAY,
      ),
    ).toBe(true)
  })

  test('leaves three finished sprints in the past and computes the velocity over them', async () => {
    const project = await prisma.db.project.findFirstOrThrow({
      where: { key: 'APP', workspace: { slug: STUDIO_SLUG } },
      include: { sprints: { orderBy: { number: 'asc' } } },
    })

    expect(project.sprints.map(({ state }) => state)).toEqual([
      SPRINT_STATE.COMPLETED,
      SPRINT_STATE.COMPLETED,
      SPRINT_STATE.COMPLETED,
      SPRINT_STATE.ACTIVE,
      SPRINT_STATE.PLANNED,
    ])

    const finished = project.sprints.filter(
      ({ state }) => state === SPRINT_STATE.COMPLETED,
    )

    for (const sprint of finished) {
      expect(sprint.endDate?.getTime()).toBeLessThan(Date.now())
    }

    const velocity = await app
      .get(SprintChartsService, { strict: false })
      .velocityOf(project.id)

    expect(velocity).toHaveLength(3)
    expect(
      new Set(velocity.map(({ completedPoints }) => completedPoints)).size,
    ).toBe(3)
    expect(velocity.every(({ startPoints }) => startPoints > 0)).toBe(true)

    const active = project.sprints.find(({ state }) => state === SPRINT_STATE.ACTIVE)

    if (!active) throw new Error('no active sprint')

    const burndown = await app
      .get(SprintChartsService, { strict: false })
      .burndownOf(project.id, active, 'UTC')

    expect(burndown.days.length).toBeGreaterThan(3)
  })

  test('hides the tasks closed over 14 days ago from the board and keeps them in the list', async () => {
    const person = await prisma.db.user.findUniqueOrThrow({
      where: { email: `olena${DEMO_EMAIL_DOMAIN}` },
    })

    const context = await app
      .get(WorkspaceAccessService, { strict: false })
      .findContext(person.id, STUDIO_SLUG)

    if (!context) throw new Error('no context')

    const board = await app
      .get(BoardService, { strict: false })
      .board(context, person.id, 'WEB', boardQuerySchema.parse({}))

    const edge = Date.now() - BOARD_CLOSED_DAYS * MS_PER_DAY

    const tasks = await listTasks(prisma, STUDIO_SLUG, 'WEB')

    const old = tasks.filter(({ closedAt }) => closedAt && closedAt.getTime() < edge)

    const boardIds = new Set(board.tasks.map(({ id }) => id))

    expect(old.length).toBeGreaterThanOrEqual(8)
    expect(old.some(({ id }) => boardIds.has(id))).toBe(false)
    expect(board.tasks.length).toBeGreaterThan(30)
    expect(board.tasks.some(({ closedAt }) => closedAt !== null)).toBe(true)
  })

  test('fills the kanban with labels, templates, subtasks, links, a guest, long titles and every status category', async () => {
    const project = await prisma.db.project.findFirstOrThrow({
      where: { key: 'WEB', workspace: { slug: STUDIO_SLUG } },
      include: {
        labels: true,
        templates: true,
        guests: true,
        tasks: { include: { status: true, labels: true } },
      },
    })

    const categories = new Set(project.tasks.map(({ status }) => status.category))

    expect(categories).toEqual(new Set(Object.values(STATUS_CATEGORY)))
    expect(project.labels).toHaveLength(5)
    expect(project.templates.map(({ name }) => name).toSorted()).toEqual([
      'Баг',
      'Сторінка',
    ])
    expect(project.guests).toHaveLength(1)
    expect(project.tasks.filter(({ parentId }) => parentId !== null)).toHaveLength(7)
    expect(
      project.tasks.filter(({ labels }) => labels.length > 0).length,
    ).toBeGreaterThan(40)
    expect(project.tasks.some(({ title }) => title.length > LONG_TITLE_LENGTH)).toBe(
      true,
    )
    expect(project.tasks.every(({ title }) => title.length <= TITLE_LIMIT)).toBe(
      true,
    )
    expect(
      project.tasks.some(({ description }) => description.includes('- [ ]')),
    ).toBe(true)

    const today = new Date().toISOString().slice(0, 10)

    const dueDates = project.tasks.flatMap(({ dueDate }) =>
      dueDate ? [dueDate.toISOString().slice(0, 10)] : [],
    )

    expect(dueDates.some((date) => date < today)).toBe(true)
    expect(dueDates).toContain(today)
    expect(dueDates.some((date) => date > today)).toBe(true)

    const links = await prisma.db.taskLink.findMany({
      where: { from: { projectId: project.id } },
    })

    expect(links.map(({ type }) => type).toSorted()).toEqual([
      TASK_LINK_TYPE.BLOCKS,
      TASK_LINK_TYPE.RELATES,
    ])
  })

  test('gives the thesis project its own statuses', async () => {
    const statuses = await prisma.db.status.findMany({
      where: { project: { key: 'THS', workspace: { slug: STUDIO_SLUG } } },
      orderBy: { rank: 'asc' },
    })

    expect(statuses.map(({ name }) => name)).toEqual(THESIS_STATUSES)
  })

  test('records comments, some edited, and time by several people', async () => {
    for (const key of ['WEB', 'APP']) {
      const where = { task: { project: { key, workspace: { slug: STUDIO_SLUG } } } }

      const comments = await prisma.db.taskComment.findMany({ where })

      const entries = await prisma.db.timeEntry.findMany({ where })

      expect(comments.length).toBeGreaterThan(3)
      expect(comments.some(({ editedAt }) => editedAt !== null)).toBe(true)
      expect(new Set(entries.map(({ authorId }) => authorId)).size).toBeGreaterThan(
        2,
      )
    }
  })

  test('leaves one timer running for Olena, started in the past', async () => {
    const timers = await prisma.db.taskTimer.findMany({
      where: { user: { email: { endsWith: DEMO_EMAIL_DOMAIN } } },
      include: { user: true },
    })

    expect(timers).toHaveLength(1)
    expect(timers[0]?.user.email).toBe(`olena${DEMO_EMAIL_DOMAIN}`)
    expect(Date.now() - (timers[0]?.startedAt.getTime() ?? 0)).toBeGreaterThan(
      30 * MS_PER_MINUTE,
    )
  })

  test('saves projects and tasks of the studio for Olena and Sofiia', async () => {
    const items = await prisma.db.savedItem.findMany({
      where: { user: { email: { endsWith: DEMO_EMAIL_DOMAIN } } },
      select: {
        user: { select: { email: true } },
        taskId: true,
        projectId: true,
        project: { select: { key: true } },
        task: { select: { project: { select: { key: true } } } },
      },
    })

    const owners = new Set(items.map(({ user }) => user.email))

    const keys = items.map(({ project, task }) => project?.key ?? task?.project.key)

    expect(items).toHaveLength(SAVED_COUNT)
    expect(items.filter(({ taskId }) => taskId !== null)).toHaveLength(SAVED_TASKS)
    expect(items.filter(({ projectId }) => projectId !== null)).toHaveLength(
      SAVED_PROJECTS,
    )
    expect([...owners].toSorted()).toEqual([
      `olena${DEMO_EMAIL_DOMAIN}`,
      `sofiia${DEMO_EMAIL_DOMAIN}`,
    ])
    expect(new Set(keys)).toEqual(new Set(['WEB', 'APP']))
  })

  test('says in the report which projects to look at', () => {
    for (const key of ['WEB', 'APP', 'THS', 'PROMO', 'LIT']) {
      expect(report).toContain(key)
    }
  })
})
