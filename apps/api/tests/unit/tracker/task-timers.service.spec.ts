import { Test } from '@nestjs/testing'
import { afterEach, beforeAll, beforeEach, describe, expect, test, vi } from 'vitest'
import { SOCKET_EVENT } from '@atrium/shared'
import { UsersService } from '@modules/identity/users'
import { UsersRepository } from '@modules/identity/users/users.repository'
import { RealtimeService } from '@modules/realtime'
import { ProjectAccessService } from '@modules/tracker/projects/access'
import { ProjectAccessRepository } from '@modules/tracker/projects/access/project-access.repository'
import { TaskTimersService } from '@modules/tracker/task-timers'
import { TaskTimersRepository } from '@modules/tracker/task-timers/task-timers.repository'
import { TimeEntriesService } from '@modules/tracker/time-entries'
import { TimeEntriesRepository } from '@modules/tracker/time-entries/time-entries.repository'
import { PrismaService } from '@common/prisma'
import { db, fakePrisma, resetFakePrisma } from '../../support/fake-prisma'
import {
  addProject,
  addStatus,
  addTask,
  addTaskTimer,
  addUser,
  addWorkspace,
  join,
} from '../../support/seed'

const realtime = { toUser: vi.fn(), toProject: vi.fn() }

let service: TaskTimersService

beforeAll(async () => {
  const moduleRef = await Test.createTestingModule({
    providers: [
      TaskTimersService,
      TaskTimersRepository,
      TimeEntriesService,
      TimeEntriesRepository,
      ProjectAccessService,
      ProjectAccessRepository,
      UsersRepository,
      UsersService,
      { provide: PrismaService, useValue: fakePrisma },
      { provide: RealtimeService, useValue: realtime },
    ],
  }).compile()

  service = moduleRef.get(TaskTimersService)
})

beforeEach(() => {
  resetFakePrisma()
  realtime.toUser.mockClear()
  realtime.toProject.mockClear()
  vi.useFakeTimers({ toFake: ['Date'] })
  vi.setSystemTime(new Date('2026-12-11T10:30:00.000Z'))
})

afterEach(() => vi.useRealTimers())

function seed() {
  const workspace = addWorkspace('team')
  const project = addProject(workspace.id, 'WEB')
  const status = addStatus(project.id, 'a')
  const user = addUser('Owen')
  const other = addUser('Olga')
  join(user.id, workspace.id, 'member')
  join(other.id, workspace.id, 'member')
  const task = addTask(project, status.id, user.id)

  return { workspace, project, status, user, other, task }
}

describe('TaskTimersService, the stops of the server', () => {
  describe('closeInProject', () => {
    test('closes every timer on the tasks of the project only, saving the whole minutes', async () => {
      const { workspace, project, status, user, other, task } = seed()
      const elsewhere = addProject(workspace.id, 'APP')
      const foreignTask = addTask(elsewhere, status.id, user.id)
      addTaskTimer(task.id, user.id, {
        startedAt: new Date('2026-12-11T10:00:30.000Z'),
      })
      addTaskTimer(foreignTask.id, other.id)

      const closed = await service.closeInProject(project.id)

      expect(closed).toHaveLength(1)
      expect(db.timeEntries).toMatchObject([
        { authorId: user.id, taskId: task.id, minutes: 29, note: '' },
      ])
      expect(db.taskTimers.map(({ userId }) => userId)).toEqual([other.id])
    })

    test('saves a timer under a minute as no entry and drops it', async () => {
      const { project, user, task } = seed()
      addTaskTimer(task.id, user.id, {
        startedAt: new Date('2026-12-11T10:29:30.000Z'),
      })

      const closed = await service.closeInProject(project.id)

      expect(closed).toMatchObject([{ entry: null }])
      expect(db.taskTimers).toHaveLength(0)
      expect(db.timeEntries).toHaveLength(0)
    })

    test('sends nothing: the events wait for the commit', async () => {
      const { project, user, task } = seed()
      addTaskTimer(task.id, user.id)

      await service.closeInProject(project.id)

      expect(realtime.toUser).not.toHaveBeenCalled()
      expect(realtime.toProject).not.toHaveBeenCalled()
    })
  })

  describe('closeOnTasks', () => {
    test('closes the timers on the given tasks only, saving the time of each', async () => {
      const { project, status, user, other, task } = seed()
      const second = addTask(project, status.id, user.id)
      const kept = addTask(project, status.id, user.id)
      addTaskTimer(task.id, user.id, {
        startedAt: new Date('2026-12-11T10:00:30.000Z'),
      })
      addTaskTimer(second.id, other.id, {
        startedAt: new Date('2026-12-11T09:30:00.000Z'),
      })
      addTaskTimer(kept.id, addUser('Ola').id)

      const closed = await service.closeOnTasks([task.id, second.id])

      expect(closed).toHaveLength(2)
      expect(db.timeEntries).toMatchObject([
        { authorId: user.id, taskId: task.id, minutes: 29 },
        { authorId: other.id, taskId: second.id, minutes: 60 },
      ])
      expect(db.taskTimers.map(({ taskId }) => taskId)).toEqual([kept.id])
    })

    test('does nothing for no tasks, and sends nothing before the commit', async () => {
      const { task, user } = seed()
      addTaskTimer(task.id, user.id)

      expect(await service.closeOnTasks([])).toEqual([])
      expect(db.taskTimers).toHaveLength(1)

      await service.closeOnTasks([task.id])

      expect(realtime.toUser).not.toHaveBeenCalled()
    })
  })

  describe('closeOfUserInWorkspace', () => {
    test('closes the timer when its task is in the workspace', async () => {
      const { workspace, user, task } = seed()
      addTaskTimer(task.id, user.id)

      await service.closeOfUserInWorkspace(user.id, workspace.id)

      expect(db.taskTimers).toHaveLength(0)
      expect(db.timeEntries).toHaveLength(1)
    })

    test('keeps the timer on a task of another workspace and of another user', async () => {
      const { workspace, user, other, task } = seed()
      const second = addWorkspace('second')
      const secondProject = addProject(second.id, 'APP')
      const secondStatus = addStatus(secondProject.id, 'a')
      const secondTask = addTask(secondProject, secondStatus.id, user.id)
      addTaskTimer(secondTask.id, user.id)
      addTaskTimer(task.id, other.id)

      await service.closeOfUserInWorkspace(user.id, workspace.id)

      expect(db.taskTimers).toHaveLength(2)
    })
  })

  describe('closeOfUserInProject', () => {
    test('closes the timer of that user on the project and no other', async () => {
      const { project, user, other, task } = seed()
      addTaskTimer(task.id, user.id)

      await service.closeOfUserInProject(other.id, project.id)

      expect(db.taskTimers).toHaveLength(1)

      await service.closeOfUserInProject(user.id, project.id)

      expect(db.taskTimers).toHaveLength(0)
      expect(db.timeEntries).toHaveLength(1)
    })
  })

  describe('announceStops', () => {
    test('tells the person and, for a saved entry, the project room', async () => {
      const { project, user, task } = seed()
      addTaskTimer(task.id, user.id)

      const closed = await service.closeInProject(project.id)

      await service.announceStops(closed)

      const [call] = realtime.toUser.mock.calls

      expect(call).toEqual([
        user.id,
        SOCKET_EVENT.TIMER_STOPPED,
        {
          taskId: task.id,
          entry: expect.objectContaining({
            minutes: 30,
            author: { id: user.id, name: 'Owen' },
          }),
        },
      ])
      expect(realtime.toProject).toHaveBeenCalledWith(
        project.id,
        SOCKET_EVENT.TIME_ENTRY_CREATED,
        {
          originId: null,
          projectId: project.id,
          taskId: task.id,
          entry: call?.[2].entry,
        },
      )
    })

    test('sends a null entry for a timer under a minute and nothing to the project', async () => {
      const { project, user, task } = seed()
      addTaskTimer(task.id, user.id, {
        startedAt: new Date('2026-12-11T10:29:45.000Z'),
      })

      await service.announceStops(await service.closeInProject(project.id))

      expect(realtime.toUser).toHaveBeenCalledWith(
        user.id,
        SOCKET_EVENT.TIMER_STOPPED,
        { taskId: task.id, entry: null },
      )
      expect(realtime.toProject).not.toHaveBeenCalled()
    })
  })
})

describe('TaskTimersService, the discarded timers', () => {
  test('finds who runs a timer in the project', async () => {
    const { project, status, user, other, task } = seed()
    const otherTask = addTask(project, status.id, user.id)
    addTaskTimer(task.id, user.id)
    addTaskTimer(otherTask.id, other.id)

    expect(await service.findInProject(project.id)).toHaveLength(2)
  })

  test('leaves the timers of other projects out', async () => {
    const { workspace, status, user, project } = seed()
    const elsewhere = addProject(workspace.id, 'APP')
    addTaskTimer(addTask(elsewhere, status.id, user.id).id, user.id)

    expect(await service.findInProject(project.id)).toEqual([])
  })

  test('tells those people that the timer is gone, with no entry', () => {
    const { user, task } = seed()

    service.publishDiscarded([{ userId: user.id, taskId: task.id }])

    expect(realtime.toUser).toHaveBeenCalledWith(
      user.id,
      SOCKET_EVENT.TIMER_STOPPED,
      { taskId: task.id, entry: null },
    )
  })
})
