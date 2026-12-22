import { Test } from '@nestjs/testing'
import { afterEach, beforeAll, beforeEach, describe, expect, test, vi } from 'vitest'
import { UsersService } from '@modules/identity/users'
import { UsersRepository } from '@modules/identity/users/users.repository'
import { ProjectAccessService } from '@modules/tracker/projects/access'
import { ProjectAccessRepository } from '@modules/tracker/projects/access/project-access.repository'
import { TaskTimersCloseService } from '@modules/tracker/task-timers/task-timers-close.service'
import { TaskTimersRepository } from '@modules/tracker/task-timers/task-timers.repository'
import { TimeEntriesService } from '@modules/tracker/time-entries'
import { TimeEntriesRepository } from '@modules/tracker/time-entries/time-entries.repository'
import { PrismaService } from '@common/prisma'
import { PROJECT_KEY, TEAM_SLUG } from '@tests/support/constants'
import { db, fakePrisma, resetFakePrisma } from '@tests/support/fake-prisma'
import { NO_AVATARS_PROVIDERS } from '@tests/support/fakes/no-avatars'
import { addProject, addStatus } from '@tests/support/seed/projects'
import { addTask } from '@tests/support/seed/tasks'
import { addTaskTimer } from '@tests/support/seed/time'
import { addUser } from '@tests/support/seed/users'
import { addWorkspace, join } from '@tests/support/seed/workspaces'

const NOW = new Date('2026-12-11T10:30:00.000Z')

let service: TaskTimersCloseService

let repository: TaskTimersRepository

beforeAll(async () => {
  const moduleRef = await Test.createTestingModule({
    providers: [
      ...NO_AVATARS_PROVIDERS,
      TaskTimersCloseService,
      TaskTimersRepository,
      TimeEntriesService,
      TimeEntriesRepository,
      ProjectAccessService,
      ProjectAccessRepository,
      UsersRepository,
      UsersService,
      { provide: PrismaService, useValue: fakePrisma },
    ],
  }).compile()

  service = moduleRef.get(TaskTimersCloseService)
  repository = moduleRef.get(TaskTimersRepository)
})

beforeEach(() => {
  resetFakePrisma()
  vi.useFakeTimers({ toFake: ['Date'] })
  vi.setSystemTime(NOW)
})

afterEach(() => vi.useRealTimers())

function seed() {
  const workspace = addWorkspace(TEAM_SLUG)
  const project = addProject(workspace.id, PROJECT_KEY)
  const status = addStatus(project.id, 'a')
  const user = addUser('Owen')
  join(user.id, workspace.id, 'member')
  const task = addTask(project, status.id, user.id)

  return { user, task }
}

async function runningOf(userId: string) {
  const row = await repository.selectOfUser(userId)

  if (!row) throw new Error('The timer is not seeded')

  return row
}

describe('TaskTimersCloseService', () => {
  describe('close', () => {
    test('drops the timer and saves the whole minutes as a time entry', async () => {
      const { user, task } = seed()
      addTaskTimer(task.id, user.id, {
        startedAt: new Date('2026-12-11T10:00:30.000Z'),
      })

      const closed = await service.close(await runningOf(user.id), NOW)

      expect(closed?.entry).toMatchObject({ authorId: user.id, minutes: 29 })
      expect(db.taskTimers).toHaveLength(0)
      expect(db.timeEntries).toMatchObject([
        { authorId: user.id, taskId: task.id, minutes: 29, note: '' },
      ])
    })

    test('drops a timer under a minute and saves no entry', async () => {
      const { user, task } = seed()
      addTaskTimer(task.id, user.id, {
        startedAt: new Date('2026-12-11T10:29:30.000Z'),
      })

      const closed = await service.close(await runningOf(user.id), NOW)

      expect(closed?.entry).toBeNull()
      expect(db.taskTimers).toHaveLength(0)
      expect(db.timeEntries).toHaveLength(0)
    })

    test('is null when the timer is already gone', async () => {
      const { user, task } = seed()
      addTaskTimer(task.id, user.id)
      const running = await runningOf(user.id)
      db.taskTimers.length = 0

      expect(await service.close(running, NOW)).toBeNull()
      expect(db.timeEntries).toHaveLength(0)
    })
  })

  describe('closeRunning', () => {
    test('has nothing to close without a running timer', async () => {
      expect(await service.closeRunning(null, NOW)).toEqual([])
    })

    test('closes the running timer', async () => {
      const { user, task } = seed()
      addTaskTimer(task.id, user.id)

      const closed = await service.closeRunning(await runningOf(user.id), NOW)

      expect(closed).toHaveLength(1)
      expect(db.taskTimers).toHaveLength(0)
    })
  })

  describe('closeRows', () => {
    test('does nothing for no rows', async () => {
      expect(await service.closeRows([])).toEqual([])
    })

    test('closes every row, each with the entry of its owner', async () => {
      const { user, task } = seed()
      addTaskTimer(task.id, user.id)

      const closed = await service.closeRows([await runningOf(user.id)])

      expect(closed).toHaveLength(1)
      expect(closed[0]?.entry).toMatchObject({ authorId: user.id, minutes: 30 })
      expect(db.taskTimers).toHaveLength(0)
    })
  })
})
