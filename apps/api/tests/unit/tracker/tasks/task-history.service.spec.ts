import { Test } from '@nestjs/testing'
import { beforeAll, beforeEach, describe, expect, test } from 'vitest'
import { TASK_EVENT_TYPE } from '@atrium/shared'
import { TaskHistoryService } from '@modules/tracker/tasks/history'
import { TaskHistoryRepository } from '@modules/tracker/tasks/history/task-history.repository'
import { PrismaService } from '@common/prisma'
import { PROJECT_KEY, TEAM_SLUG, UNKNOWN_ID } from '@tests/support/constants'
import { db, fakePrisma, resetFakePrisma } from '@tests/support/fake-prisma'
import { addProject, addStatus } from '@tests/support/seed/projects'
import { addTask, addTaskEvent } from '@tests/support/seed/tasks'
import { addUser } from '@tests/support/seed/users'
import { addWorkspace } from '@tests/support/seed/workspaces'

const CREATED = { type: TASK_EVENT_TYPE.CREATED, before: null, after: null } as const

let service: TaskHistoryService

beforeAll(async () => {
  const moduleRef = await Test.createTestingModule({
    providers: [
      TaskHistoryService,
      TaskHistoryRepository,
      { provide: PrismaService, useValue: fakePrisma },
    ],
  }).compile()

  service = moduleRef.get(TaskHistoryService)
})

beforeEach(() => resetFakePrisma())

function seedTasks() {
  const workspace = addWorkspace(TEAM_SLUG)
  const project = addProject(workspace.id, PROJECT_KEY)
  const status = addStatus(project.id, 'a')
  const user = addUser('Owen')
  const task = addTask(project, status.id, user.id)
  const otherTask = addTask(project, status.id, user.id)

  return { user, task, otherTask }
}

describe('TaskHistoryService', () => {
  describe('findFeedPage', () => {
    test('returns the newest events of the task first, up to the size', async () => {
      const { user, task, otherTask } = seedTasks()
      addTaskEvent(task.id, user.id, CREATED, new Date('2026-01-01'))
      const middle = addTaskEvent(task.id, user.id, CREATED, new Date('2026-01-02'))
      const newest = addTaskEvent(task.id, user.id, CREATED, new Date('2026-01-03'))
      addTaskEvent(otherTask.id, user.id, CREATED, new Date('2026-01-04'))

      const events = await service.findFeedPage(task.id, 2)

      expect(events.map(({ id }) => id)).toEqual([newest.id, middle.id])
      expect(events[0]).toEqual({
        id: newest.id,
        actorId: user.id,
        type: TASK_EVENT_TYPE.CREATED,
        before: null,
        after: null,
        createdAt: newest.createdAt,
      })
    })

    test('returns only the events older than the cursor', async () => {
      const { user, task } = seedTasks()
      const createdAt = new Date('2026-01-02')
      const oldest = addTaskEvent(task.id, user.id, CREATED, new Date('2026-01-01'))
      const tied = addTaskEvent(task.id, user.id, CREATED, createdAt, 'a')
      addTaskEvent(task.id, user.id, CREATED, createdAt, 'b')
      addTaskEvent(task.id, user.id, CREATED, new Date('2026-01-03'))

      const events = await service.findFeedPage(task.id, 10, { createdAt, id: 'b' })

      expect(events.map(({ id }) => id)).toEqual([tied.id, oldest.id])
    })
  })

  describe('recordChanges', () => {
    const NO_LABELS: { labelId: string }[] = []

    const SOURCE = {
      title: 'Plan',
      description: '',
      statusId: 'a',
      assigneeId: null,
      dueDate: null,
      estimateMinutes: null,
      priority: 'none',
      points: null,
      sprintId: null,
      parentId: null,
      labels: NO_LABELS,
    } as const

    test('records an event for every field that differs, for the task and the actor', async () => {
      const { user, task } = seedTasks()
      const prior = { ...SOURCE, status: { category: 'unstarted' } } as const
      const updatedTask = {
        ...SOURCE,
        id: task.id,
        title: 'Plan v2',
        priority: 'high' as const,
      }

      await service.recordChanges(user.id, prior, updatedTask, 'unstarted')

      expect(
        db.taskEvents.map(({ taskId, actorId, type }) => ({
          taskId,
          actorId,
          type,
        })),
      ).toEqual([
        {
          taskId: task.id,
          actorId: user.id,
          type: TASK_EVENT_TYPE.PRIORITY_CHANGED,
        },
        { taskId: task.id, actorId: user.id, type: TASK_EVENT_TYPE.TITLE_CHANGED },
      ])
    })

    test('records nothing when nothing differs', async () => {
      const { user, task } = seedTasks()
      const prior = { ...SOURCE, status: { category: 'unstarted' } } as const

      await service.recordChanges(
        user.id,
        prior,
        { ...SOURCE, id: task.id },
        'unstarted',
      )

      expect(db.taskEvents).toEqual([])
    })
  })

  describe('findCompletionsByWeek', () => {
    const PROJECT_ID = UNKNOWN_ID

    const DONE_IDS = ['0195d6c0-0000-7000-8000-000000000002']

    test('answers the rows of the query and asks for the project, the done statuses, the day and the zone', async () => {
      const rows = [{ weekStart: '2026-12-07', completed: 3 }]

      fakePrisma.$queryRaw.mockResolvedValueOnce(rows)

      const weeks = await service.findCompletionsByWeek(
        PROJECT_ID,
        DONE_IDS,
        '2026-10-19',
        'Europe/Kyiv',
      )

      const [query] = fakePrisma.$queryRaw.mock.calls[0] ?? []

      expect(weeks).toEqual(rows)
      expect(query).toMatchObject({
        values: expect.arrayContaining([
          PROJECT_ID,
          DONE_IDS,
          '2026-10-19',
          'Europe/Kyiv',
        ]),
      })
    })
  })

  describe('findCycleStats', () => {
    const PROJECT_ID = UNKNOWN_ID

    test('answers the one row of the query', async () => {
      const row = { tasks: 2, averageSeconds: 5430, medianSeconds: 3600 }

      fakePrisma.$queryRaw.mockResolvedValueOnce([row])

      const stats = await service.findCycleStats(PROJECT_ID, [], '2026-10-19', 'UTC')

      expect(stats).toEqual(row)
    })

    test('answers no cycles when the query returns nothing', async () => {
      fakePrisma.$queryRaw.mockResolvedValueOnce([])

      const stats = await service.findCycleStats(PROJECT_ID, [], '2026-10-19', 'UTC')

      expect(stats).toEqual({ tasks: 0, averageSeconds: null, medianSeconds: null })
    })
  })
})
