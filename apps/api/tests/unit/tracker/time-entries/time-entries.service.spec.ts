import { Test } from '@nestjs/testing'
import { beforeAll, beforeEach, describe, expect, test } from 'vitest'
import { UsersService } from '@modules/identity/users'
import { UsersRepository } from '@modules/identity/users/users.repository'
import { TimeEntriesService } from '@modules/tracker/time-entries'
import { TimeEntriesRepository } from '@modules/tracker/time-entries/time-entries.repository'
import { PrismaService } from '@common/prisma'
import { PROJECT_KEY, TEAM_SLUG } from '@tests/support/constants'
import { fakePrisma, resetFakePrisma } from '@tests/support/fake-prisma'
import { NO_AVATARS_PROVIDERS } from '@tests/support/fakes/no-avatars'
import { addProject, addStatus } from '@tests/support/seed/projects'
import { addTask } from '@tests/support/seed/tasks'
import { addTimeEntry } from '@tests/support/seed/time'
import { addUser } from '@tests/support/seed/users'
import { addWorkspace } from '@tests/support/seed/workspaces'

let service: TimeEntriesService

beforeAll(async () => {
  const moduleRef = await Test.createTestingModule({
    providers: [
      ...NO_AVATARS_PROVIDERS,
      TimeEntriesService,
      TimeEntriesRepository,
      UsersRepository,
      UsersService,
      { provide: PrismaService, useValue: fakePrisma },
    ],
  }).compile()

  service = moduleRef.get(TimeEntriesService)
})

beforeEach(() => resetFakePrisma())

function seedTasks() {
  const workspace = addWorkspace(TEAM_SLUG)
  const project = addProject(workspace.id, PROJECT_KEY)
  const status = addStatus(project.id, 'a')
  const user = addUser('Owen')
  const task = addTask(project, status.id, user.id)
  const otherTask = addTask(project, status.id, user.id)
  const emptyTask = addTask(project, status.id, user.id)

  return { workspace, user, task, otherTask, emptyTask }
}

describe('TimeEntriesService', () => {
  describe('sumByTasks', () => {
    test('adds up the minutes of every task, whoever the author is', async () => {
      const { user, task, otherTask } = seedTasks()
      const colleague = addUser('Ada')

      addTimeEntry(task.id, user.id, { minutes: 90 })
      addTimeEntry(task.id, colleague.id, { minutes: 30 })
      addTimeEntry(otherTask.id, user.id, { minutes: 5 })

      const sums = await service.sumByTasks([task.id, otherTask.id])

      expect(Object.fromEntries(sums)).toEqual({
        [task.id]: 120,
        [otherTask.id]: 5,
      })
    })

    test('leaves out a task without entries and a task that was not asked for', async () => {
      const { user, task, otherTask, emptyTask } = seedTasks()

      addTimeEntry(task.id, user.id, { minutes: 10 })
      addTimeEntry(otherTask.id, user.id, { minutes: 20 })

      const sums = await service.sumByTasks([task.id, emptyTask.id])

      expect(Object.fromEntries(sums)).toEqual({ [task.id]: 10 })
    })

    test('answers an empty map for no tasks without asking the database', async () => {
      const sums = await service.sumByTasks([])

      expect(sums.size).toBe(0)
      expect(fakePrisma.timeEntry.groupBy).not.toHaveBeenCalled()
    })
  })

  describe('sumByProject', () => {
    const FROM = new Date('2026-12-07')

    const TO = new Date('2026-12-13')

    test('adds up the entries of every task of the project in the days asked', async () => {
      const { user, task, otherTask } = seedTasks()

      addTimeEntry(task.id, user.id, { minutes: 90, date: new Date('2026-12-07') })
      addTimeEntry(otherTask.id, user.id, {
        minutes: 30,
        date: new Date('2026-12-13'),
      })
      addTimeEntry(task.id, user.id, { minutes: 5, date: new Date('2026-12-06') })
      addTimeEntry(task.id, user.id, { minutes: 7, date: new Date('2026-12-14') })

      const minutes = await service.sumByProject(task.projectId, FROM, TO)

      expect(minutes).toBe(120)
    })

    test('leaves out the entries of the tasks of another project', async () => {
      const { workspace, user, task } = seedTasks()
      const other = addProject(workspace.id, 'OTH')
      const otherTask = addTask(other, addStatus(other.id, 'a').id, user.id)

      addTimeEntry(task.id, user.id, { minutes: 10, date: FROM })
      addTimeEntry(otherTask.id, user.id, { minutes: 20, date: FROM })

      const minutes = await service.sumByProject(task.projectId, FROM, TO)

      expect(minutes).toBe(10)
    })

    test('answers zero for a project without entries', async () => {
      const { task } = seedTasks()

      expect(await service.sumByProject(task.projectId, FROM, TO)).toBe(0)
    })
  })
  describe('sumByAuthor', () => {
    const FROM = new Date('2026-12-07')

    const TO = new Date('2026-12-13')

    test('adds up the entries of each author in the days asked, over all the tasks', async () => {
      const { user, task, otherTask } = seedTasks()
      const colleague = addUser('Ada')

      addTimeEntry(task.id, user.id, { minutes: 90, date: FROM })
      addTimeEntry(otherTask.id, user.id, { minutes: 10, date: TO })
      addTimeEntry(task.id, colleague.id, { minutes: 30, date: FROM })
      addTimeEntry(task.id, user.id, { minutes: 7, date: new Date('2026-12-14') })
      addTimeEntry(task.id, user.id, { minutes: 8, date: new Date('2026-12-06') })

      const sums = await service.sumByAuthor(task.projectId, FROM, TO)

      expect(sums).toHaveLength(2)
      expect(sums).toEqual(
        expect.arrayContaining([
          { authorId: user.id, minutes: 100 },
          { authorId: colleague.id, minutes: 30 },
        ]),
      )
    })

    test('leaves out the tasks of another project', async () => {
      const { workspace, user, task } = seedTasks()
      const other = addProject(workspace.id, 'OTH')
      const foreignTask = addTask(other, addStatus(other.id, 'a').id, user.id)

      addTimeEntry(foreignTask.id, user.id, { minutes: 20, date: FROM })

      expect(await service.sumByAuthor(task.projectId, FROM, TO)).toEqual([])
    })
  })

  describe('sumByTaskAndAuthor', () => {
    const FROM = new Date('2026-12-07')

    const TO = new Date('2026-12-13')

    test('adds up the entries of a task per author in the days asked', async () => {
      const { user, task, otherTask } = seedTasks()
      const colleague = addUser('Ada')

      addTimeEntry(task.id, user.id, { minutes: 90, date: FROM })
      addTimeEntry(task.id, user.id, { minutes: 10, date: TO })
      addTimeEntry(task.id, colleague.id, { minutes: 30, date: FROM })
      addTimeEntry(otherTask.id, user.id, { minutes: 5, date: FROM })
      addTimeEntry(task.id, user.id, { minutes: 7, date: new Date('2026-12-14') })
      addTimeEntry(task.id, user.id, { minutes: 8, date: new Date('2026-12-06') })

      const sums = await service.sumByTaskAndAuthor(task.projectId, FROM, TO)

      expect(sums).toHaveLength(3)
      expect(sums).toEqual(
        expect.arrayContaining([
          { taskId: task.id, authorId: user.id, minutes: 100 },
          { taskId: task.id, authorId: colleague.id, minutes: 30 },
          { taskId: otherTask.id, authorId: user.id, minutes: 5 },
        ]),
      )
    })

    test('leaves out the tasks of another project', async () => {
      const { workspace, user, task } = seedTasks()
      const other = addProject(workspace.id, 'OTH')
      const foreignTask = addTask(other, addStatus(other.id, 'a').id, user.id)

      addTimeEntry(task.id, user.id, { minutes: 10, date: FROM })
      addTimeEntry(foreignTask.id, user.id, { minutes: 20, date: FROM })

      const sums = await service.sumByTaskAndAuthor(task.projectId, FROM, TO)

      expect(sums).toEqual([{ taskId: task.id, authorId: user.id, minutes: 10 }])
    })

    test('answers an empty list for a project without entries', async () => {
      const { task } = seedTasks()

      expect(await service.sumByTaskAndAuthor(task.projectId, FROM, TO)).toEqual([])
    })
  })

  describe('sumByTaskAuthorDay', () => {
    const FROM = new Date('2026-12-07')

    const TO = new Date('2026-12-13')

    test('adds up the entries of the tasks asked per author and day', async () => {
      const { user, task, otherTask, emptyTask } = seedTasks()

      addTimeEntry(task.id, user.id, { minutes: 20, date: FROM })
      addTimeEntry(task.id, user.id, { minutes: 25, date: FROM })
      addTimeEntry(task.id, user.id, { minutes: 5, date: TO })
      addTimeEntry(otherTask.id, user.id, { minutes: 9, date: FROM })
      addTimeEntry(task.id, user.id, { minutes: 7, date: new Date('2026-12-14') })

      const sums = await service.sumByTaskAuthorDay(
        [task.id, emptyTask.id],
        FROM,
        TO,
      )

      expect(sums).toHaveLength(2)
      expect(sums).toEqual(
        expect.arrayContaining([
          { taskId: task.id, authorId: user.id, date: FROM, minutes: 45 },
          { taskId: task.id, authorId: user.id, date: TO, minutes: 5 },
        ]),
      )
    })

    test('answers an empty list for no tasks without asking the database', async () => {
      expect(await service.sumByTaskAuthorDay([], FROM, TO)).toEqual([])
      expect(fakePrisma.timeEntry.groupBy).not.toHaveBeenCalled()
    })
  })
})
