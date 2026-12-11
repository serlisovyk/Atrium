import { Test } from '@nestjs/testing'
import { beforeAll, beforeEach, describe, expect, test } from 'vitest'
import { TimeEntriesService } from '@modules/tracker/time-entries'
import { PrismaService } from '@common/prisma'
import { fakePrisma, resetFakePrisma } from '../../support/fake-prisma'
import {
  addProject,
  addStatus,
  addTask,
  addTimeEntry,
  addUser,
  addWorkspace,
} from '../../support/seed'

let service: TimeEntriesService

beforeAll(async () => {
  const moduleRef = await Test.createTestingModule({
    providers: [
      TimeEntriesService,
      { provide: PrismaService, useValue: fakePrisma },
    ],
  }).compile()

  service = moduleRef.get(TimeEntriesService)
})

beforeEach(() => resetFakePrisma())

function seedTasks() {
  const workspace = addWorkspace('team')
  const project = addProject(workspace.id, 'WEB')
  const status = addStatus(project.id, 'a')
  const user = addUser('Owen')
  const task = addTask(project, status.id, user.id)
  const otherTask = addTask(project, status.id, user.id)
  const emptyTask = addTask(project, status.id, user.id)

  return { user, task, otherTask, emptyTask }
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
})
