import { Test } from '@nestjs/testing'
import { beforeAll, beforeEach, describe, expect, test } from 'vitest'
import { WORKSPACE_ROLE } from '@atrium/shared'
import { TaskRemindersService } from '@modules/tracker/tasks/reminders'
import { TaskRemindersRepository } from '@modules/tracker/tasks/reminders/task-reminders.repository'
import { PrismaService } from '@common/prisma'
import { db, fakePrisma, resetFakePrisma } from '@tests/support/fake-prisma'
import { addProject, addStatuses } from '@tests/support/seed/projects'
import { addTask } from '@tests/support/seed/tasks'
import { seedTeam } from '@tests/support/seed/workspaces'

const TODAY = new Date('2026-12-21')

const TOMORROW = new Date('2026-12-22')

const YESTERDAY = new Date('2026-12-20')

const OLD_DAY = new Date('2026-11-01')

const BATCH = 100

let service: TaskRemindersService

beforeAll(async () => {
  const moduleRef = await Test.createTestingModule({
    providers: [
      TaskRemindersService,
      TaskRemindersRepository,
      { provide: PrismaService, useValue: fakePrisma },
    ],
  }).compile()

  service = moduleRef.get(TaskRemindersService)
})

beforeEach(() => resetFakePrisma())

function seed() {
  const { teamId, users } = seedTeam()

  const project = addProject(teamId, 'WEB')

  const [open, done, canceled] = addStatuses(project.id, [
    'started',
    'done',
    'canceled',
  ])

  const assigneeId = users[WORKSPACE_ROLE.MEMBER].id

  const creatorId = users[WORKSPACE_ROLE.OWNER].id

  if (!open || !done || !canceled) throw new Error('statuses were not seeded')

  return { project, open, done, canceled, assigneeId, creatorId, teamId }
}

describe('TaskRemindersService', () => {
  describe('findDueOn', () => {
    test('picks an open task of the day with an assignee and tells where it lives', async () => {
      const { project, open, assigneeId, creatorId, teamId } = seed()

      const task = addTask(project, open.id, creatorId, {
        assigneeId,
        dueDate: TOMORROW,
      })

      const dueTasks = await service.findDueOn(TOMORROW, BATCH)

      expect(dueTasks).toEqual([
        {
          id: task.id,
          assigneeId,
          projectId: project.id,
          workspaceId: teamId,
          dueDate: TOMORROW,
        },
      ])
    })

    test.each([
      ['another day', { dueDate: TODAY }],
      ['no due date', { dueDate: null }],
      ['no assignee', { assigneeId: null }],
      ['the trash', { deletedAt: new Date() }],
      ['a reminder already sent for this date', { dueSoonRemindedFor: TOMORROW }],
    ])('skips a task with %s', async (_name, changes) => {
      const { project, open, assigneeId, creatorId } = seed()

      addTask(project, open.id, creatorId, {
        assigneeId,
        dueDate: TOMORROW,
        ...changes,
      })

      expect(await service.findDueOn(TOMORROW, BATCH)).toEqual([])
    })

    test('skips a task in a closed status category and a task of an archived project', async () => {
      const { project, done, canceled, assigneeId, creatorId, teamId } = seed()

      const archivedProject = addProject(teamId, 'OLD', { archivedAt: new Date() })

      const [archivedOpen] = addStatuses(archivedProject.id, ['started'])

      for (const status of [done, canceled]) {
        addTask(project, status.id, creatorId, { assigneeId, dueDate: TOMORROW })
      }

      addTask(archivedProject, archivedOpen?.id ?? '', creatorId, {
        assigneeId,
        dueDate: TOMORROW,
      })

      expect(await service.findDueOn(TOMORROW, BATCH)).toEqual([])
    })

    test('picks a task again when its due date moved after the reminder', async () => {
      const { project, open, assigneeId, creatorId } = seed()

      const task = addTask(project, open.id, creatorId, {
        assigneeId,
        dueDate: TOMORROW,
        dueSoonRemindedFor: new Date('2026-12-30'),
      })

      const dueTasks = await service.findDueOn(TOMORROW, BATCH)

      expect(dueTasks.map(({ id }) => id)).toEqual([task.id])
    })

    test('returns at most the batch', async () => {
      const { project, open, assigneeId, creatorId } = seed()

      for (let index = 0; index < 3; index += 1) {
        addTask(project, open.id, creatorId, { assigneeId, dueDate: TOMORROW })
      }

      expect(await service.findDueOn(TOMORROW, 2)).toHaveLength(2)
    })
  })

  describe('findOverdueBefore', () => {
    test('picks tasks whose due date passed, however long ago', async () => {
      const { project, open, assigneeId, creatorId } = seed()

      const recent = addTask(project, open.id, creatorId, {
        assigneeId,
        dueDate: YESTERDAY,
      })

      const old = addTask(project, open.id, creatorId, {
        assigneeId,
        dueDate: OLD_DAY,
      })

      addTask(project, open.id, creatorId, { assigneeId, dueDate: TODAY })

      const overdueTasks = await service.findOverdueBefore(TODAY, BATCH)

      expect(overdueTasks.map(({ id }) => id).toSorted()).toEqual(
        [recent.id, old.id].toSorted(),
      )
    })

    test('skips a task already reminded about this due date and picks one whose date changed', async () => {
      const { project, open, assigneeId, creatorId } = seed()

      addTask(project, open.id, creatorId, {
        assigneeId,
        dueDate: YESTERDAY,
        overdueRemindedFor: YESTERDAY,
      })

      const movedTask = addTask(project, open.id, creatorId, {
        assigneeId,
        dueDate: YESTERDAY,
        overdueRemindedFor: OLD_DAY,
      })

      const overdueTasks = await service.findOverdueBefore(TODAY, BATCH)

      expect(overdueTasks.map(({ id }) => id)).toEqual([movedTask.id])
    })

    test.each([
      ['no assignee', { assigneeId: null }],
      ['the trash', { deletedAt: new Date() }],
    ])('skips a task with %s', async (_name, changes) => {
      const { project, open, assigneeId, creatorId } = seed()

      addTask(project, open.id, creatorId, {
        assigneeId,
        dueDate: YESTERDAY,
        ...changes,
      })

      expect(await service.findOverdueBefore(TODAY, BATCH)).toEqual([])
    })
  })

  describe('markDueSoon and markOverdue', () => {
    test('keep the reminded due date on the tasks and leave updatedAt alone', async () => {
      const { project, open, assigneeId, creatorId } = seed()

      const soon = addTask(project, open.id, creatorId, {
        assigneeId,
        dueDate: TOMORROW,
      })

      const late = addTask(project, open.id, creatorId, {
        assigneeId,
        dueDate: OLD_DAY,
      })

      const other = addTask(project, open.id, creatorId, {
        assigneeId,
        dueDate: TOMORROW,
      })

      const updatedAt = soon.updatedAt

      await service.markDueSoon([soon.id], TOMORROW)
      await service.markOverdue([late.id], TODAY)

      expect(soon.dueSoonRemindedFor).toEqual(TOMORROW)
      expect(soon.overdueRemindedFor).toBeNull()
      expect(late.overdueRemindedFor).toEqual(OLD_DAY)
      expect(other.dueSoonRemindedFor).toBeNull()
      expect(soon.updatedAt).toBe(updatedAt)
      expect(db.tasks).toHaveLength(3)
    })

    test('do nothing for an empty list', async () => {
      await service.markDueSoon([], TOMORROW)
      await service.markOverdue([], TODAY)

      expect(fakePrisma.$executeRaw).not.toHaveBeenCalled()
    })
  })
})
