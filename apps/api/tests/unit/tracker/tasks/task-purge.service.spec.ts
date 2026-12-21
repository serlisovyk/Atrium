import { Test } from '@nestjs/testing'
import { afterEach, beforeAll, beforeEach, describe, expect, test, vi } from 'vitest'
import { TASK_EVENT_TYPE, TRASH_RETENTION_DAYS } from '@atrium/shared'
import { TaskPurgeService } from '@modules/tracker/tasks/purge'
import { TRASH_PURGE_BATCH_SIZE } from '@modules/tracker/tasks/purge/task-purge.constants'
import { TaskPurgeRepository } from '@modules/tracker/tasks/purge/task-purge.repository'
import { PrismaService } from '@common/prisma'
import { MS_PER_DAY } from '@shared/constants'
import { db, fakePrisma, resetFakePrisma } from '@tests/support/fake-prisma'
import { addProject } from '@tests/support/seed/projects'
import {
  addComment,
  addTask,
  addTaskEvent,
  seedTrash,
} from '@tests/support/seed/tasks'

const RESTORED = {
  type: TASK_EVENT_TYPE.RESTORED,
  before: null,
  after: null,
} as const

const NOW = new Date('2026-12-16T03:00:00.000Z')

const BIG_BATCH_COUNT = TRASH_PURGE_BATCH_SIZE * 2 + 200

let service: TaskPurgeService

beforeAll(async () => {
  const moduleRef = await Test.createTestingModule({
    providers: [
      TaskPurgeService,
      TaskPurgeRepository,
      { provide: PrismaService, useValue: fakePrisma },
    ],
  }).compile()

  service = moduleRef.get(TaskPurgeService)
})

beforeEach(() => {
  resetFakePrisma()
  vi.useFakeTimers({ toFake: ['Date'] })
  vi.setSystemTime(NOW)
})

afterEach(() => vi.useRealTimers())

function deletedDaysAgo(days: number): Date {
  return new Date(NOW.getTime() - days * MS_PER_DAY)
}

function remainingIds() {
  return db.tasks.map(({ id }) => id)
}

describe('TaskPurgeService', () => {
  describe('purgeExpired', () => {
    test('deletes a task that has been in the trash longer than the retention and returns how many', async () => {
      const { trash } = seedTrash()

      trash({ deletedAt: deletedDaysAgo(TRASH_RETENTION_DAYS + 1) })
      trash({ deletedAt: deletedDaysAgo(90) })

      const count = await service.purgeExpired()

      expect(count).toBe(2)
      expect(db.tasks).toHaveLength(0)
    })

    test('keeps a task deleted within the retention, the last day included', async () => {
      const { trash } = seedTrash()

      const yesterday = trash({ deletedAt: deletedDaysAgo(1) })
      const lastDay = trash({ deletedAt: deletedDaysAgo(TRASH_RETENTION_DAYS - 1) })

      expect(await service.purgeExpired()).toBe(0)
      expect(remainingIds()).toEqual([yesterday.id, lastDay.id])
    })

    test('keeps the live tasks, whatever their age', async () => {
      const { trash, addLiveTask } = seedTrash()

      const old = addLiveTask({ createdAt: deletedDaysAgo(400) })

      trash({ deletedAt: deletedDaysAgo(31) })

      await service.purgeExpired()

      expect(remainingIds()).toEqual([old.id])
    })

    test('deletes the tasks of every project', async () => {
      const first = seedTrash()

      first.trash({ deletedAt: deletedDaysAgo(40) })
      first.addLiveTask()

      const other = addProject(first.teamId, 'API')

      const second = addTask(other, first.statusId, first.ownerId, {
        deletedAt: deletedDaysAgo(40),
      })

      expect(await service.purgeExpired()).toBe(2)
      expect(remainingIds()).not.toContain(second.id)
      expect(db.tasks).toHaveLength(1)
    })

    test('deletes the subtasks, the history and the comments of a purged task with it', async () => {
      const { trash, addLiveTask, ownerId } = seedTrash()

      const parent = trash({ deletedAt: deletedDaysAgo(31) })
      const child = trash({ parentId: parent.id, deletedAt: deletedDaysAgo(31) })
      const kept = addLiveTask()

      addComment(parent.id, ownerId, { body: 'a note' })
      addTaskEvent(child.id, ownerId, RESTORED)
      addTaskEvent(kept.id, ownerId, RESTORED)

      await service.purgeExpired()

      expect(remainingIds()).toEqual([kept.id])
      expect(db.taskComments).toHaveLength(0)
      expect(db.taskEvents.map(({ taskId }) => taskId)).toEqual([kept.id])
    })

    test('deletes in batches until nothing is due and counts them all', async () => {
      const { trash, addLiveTask } = seedTrash()

      for (let index = 0; index < BIG_BATCH_COUNT; index += 1) {
        trash({ deletedAt: deletedDaysAgo(31) })
      }

      const kept = addLiveTask()

      const count = await service.purgeExpired()

      expect(count).toBe(BIG_BATCH_COUNT)
      expect(remainingIds()).toEqual([kept.id])
      expect(fakePrisma.task.deleteMany).toHaveBeenCalledTimes(3)
    })

    test('does nothing when the trash is empty', async () => {
      seedTrash().addLiveTask()

      expect(await service.purgeExpired()).toBe(0)
      expect(db.tasks).toHaveLength(1)
    })
  })
})
