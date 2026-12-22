import { EventEmitter2 } from '@nestjs/event-emitter'
import { Test } from '@nestjs/testing'
import { afterEach, beforeAll, beforeEach, describe, expect, test, vi } from 'vitest'
import { UsersService } from '@modules/identity/users'
import { UsersRepository } from '@modules/identity/users/users.repository'
import { ProjectAccessService } from '@modules/tracker/projects/access'
import { ProjectAccessRepository } from '@modules/tracker/projects/access/project-access.repository'
import { TaskTimersService, TIMER_STOP_SOURCE } from '@modules/tracker/task-timers'
import { TaskTimersCloseService } from '@modules/tracker/task-timers/task-timers-close.service'
import { TaskTimersRepository } from '@modules/tracker/task-timers/task-timers.repository'
import { TimeEntriesService } from '@modules/tracker/time-entries'
import { TimeEntriesRepository } from '@modules/tracker/time-entries/time-entries.repository'
import { PrismaService } from '@common/prisma'
import { TASK_TIMER_BUS_EVENT } from '@shared/constants'
import { PROJECT_KEY, TEAM_SLUG } from '@tests/support/constants'
import { db, fakePrisma, resetFakePrisma } from '@tests/support/fake-prisma'
import { NO_AVATARS_PROVIDERS } from '@tests/support/fakes/no-avatars'
import { addProject, addStatus } from '@tests/support/seed/projects'
import { addTask } from '@tests/support/seed/tasks'
import { addTaskTimer } from '@tests/support/seed/time'
import { addUser } from '@tests/support/seed/users'
import { addWorkspace, join } from '@tests/support/seed/workspaces'

const bus = { emitAsync: vi.fn() }

let service: TaskTimersService

let timeEntries: TimeEntriesService

beforeAll(async () => {
  const moduleRef = await Test.createTestingModule({
    providers: [
      ...NO_AVATARS_PROVIDERS,
      TaskTimersService,
      TaskTimersRepository,
      TaskTimersCloseService,
      TimeEntriesService,
      TimeEntriesRepository,
      ProjectAccessService,
      ProjectAccessRepository,
      UsersRepository,
      UsersService,
      { provide: PrismaService, useValue: fakePrisma },
      { provide: EventEmitter2, useValue: bus },
    ],
  }).compile()

  service = moduleRef.get(TaskTimersService)
  timeEntries = moduleRef.get(TimeEntriesService)
})

beforeEach(() => {
  resetFakePrisma()
  bus.emitAsync.mockClear()
  vi.useFakeTimers({ toFake: ['Date'] })
  vi.setSystemTime(new Date('2026-12-11T10:30:00.000Z'))
})

afterEach(() => vi.useRealTimers())

function seed() {
  const workspace = addWorkspace(TEAM_SLUG)
  const project = addProject(workspace.id, PROJECT_KEY)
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

      const closedTimers = await service.closeInProject(project.id)

      expect(closedTimers).toHaveLength(1)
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

      const closedTimers = await service.closeInProject(project.id)

      expect(closedTimers).toMatchObject([{ entry: null }])
      expect(db.taskTimers).toHaveLength(0)
      expect(db.timeEntries).toHaveLength(0)
    })

    test('sends nothing: the events wait for the commit', async () => {
      const { project, user, task } = seed()
      addTaskTimer(task.id, user.id)

      await service.closeInProject(project.id)

      expect(bus.emitAsync).not.toHaveBeenCalled()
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

      const closedTimers = await service.closeOnTasks([task.id, second.id])

      expect(closedTimers).toHaveLength(2)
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

      expect(bus.emitAsync).not.toHaveBeenCalled()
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

      const closedTimers = await service.closeInProject(project.id)

      await service.announceStops(closedTimers)

      const entry = expect.objectContaining({
        minutes: 30,
        author: { id: user.id, name: 'Owen', avatarUrl: null },
      })

      expect(bus.emitAsync).toHaveBeenCalledWith(TASK_TIMER_BUS_EVENT.STOPPED, {
        userId: user.id,
        taskId: task.id,
        projectId: project.id,
        entry,
        source: TIMER_STOP_SOURCE.SERVER,
      })
    })

    test('announces a null entry for a timer under a minute', async () => {
      const { project, user, task } = seed()
      addTaskTimer(task.id, user.id, {
        startedAt: new Date('2026-12-11T10:29:45.000Z'),
      })

      await service.announceStops(await service.closeInProject(project.id))

      expect(bus.emitAsync).toHaveBeenCalledWith(TASK_TIMER_BUS_EVENT.STOPPED, {
        userId: user.id,
        taskId: task.id,
        projectId: project.id,
        entry: null,
        source: TIMER_STOP_SOURCE.SERVER,
      })
    })
  })
})

describe('TaskTimersService, the forgotten timers', () => {
  test('stops a timer that runs longer than 12 hours with an entry of exactly 12 hours', async () => {
    const { user, task } = seed()
    addTaskTimer(task.id, user.id, {
      date: new Date('2026-12-10'),
      startedAt: new Date('2026-12-10T21:15:30.000Z'),
    })

    const count = await service.stopForgotten()

    expect(count).toBe(1)
    expect(db.taskTimers).toHaveLength(0)
    expect(db.timeEntries).toMatchObject([
      {
        authorId: user.id,
        taskId: task.id,
        date: new Date('2026-12-10'),
        minutes: 720,
      },
    ])
  })

  test('leaves a timer of 12 hours or less running', async () => {
    const { user, other, task } = seed()
    addTaskTimer(task.id, user.id, {
      startedAt: new Date('2026-12-10T22:30:00.000Z'),
    })
    addTaskTimer(task.id, other.id, {
      startedAt: new Date('2026-12-11T09:00:00.000Z'),
    })

    const count = await service.stopForgotten()

    expect(count).toBe(0)
    expect(db.taskTimers).toHaveLength(2)
    expect(db.timeEntries).toHaveLength(0)
  })

  test('stops only the forgotten timers when others run', async () => {
    const { user, other, task } = seed()
    addTaskTimer(task.id, user.id, {
      startedAt: new Date('2026-12-09T08:00:00.000Z'),
    })
    addTaskTimer(task.id, other.id)

    await service.stopForgotten()

    expect(db.taskTimers.map(({ userId }) => userId)).toEqual([other.id])
    expect(db.timeEntries).toMatchObject([{ authorId: user.id, minutes: 720 }])
  })

  test('tells the person and the project room that the server stopped it', async () => {
    const { project, user, task } = seed()
    addTaskTimer(task.id, user.id, {
      startedAt: new Date('2026-12-10T08:00:00.000Z'),
    })

    await service.stopForgotten()

    expect(bus.emitAsync).toHaveBeenCalledWith(TASK_TIMER_BUS_EVENT.STOPPED, {
      userId: user.id,
      taskId: task.id,
      projectId: project.id,
      entry: expect.objectContaining({ minutes: 720 }),
      source: TIMER_STOP_SOURCE.SERVER,
    })
  })
})

describe('TaskTimersService, a failure while stopping the forgotten timers', () => {
  afterEach(() => vi.restoreAllMocks())

  test('still tells about the timers already stopped and rejects so the job is retried', async () => {
    const { project, user, other, task } = seed()
    addTaskTimer(task.id, user.id, {
      startedAt: new Date('2026-12-09T08:00:00.000Z'),
    })
    addTaskTimer(task.id, other.id, {
      startedAt: new Date('2026-12-09T09:00:00.000Z'),
    })

    const entries = timeEntries.create.bind(timeEntries)

    vi.spyOn(timeEntries, 'create')
      .mockImplementationOnce(entries)
      .mockRejectedValueOnce(new Error('database is gone'))

    await expect(service.stopForgotten()).rejects.toThrow('database is gone')

    expect(db.timeEntries).toHaveLength(1)
    expect(bus.emitAsync).toHaveBeenCalledTimes(1)
    expect(bus.emitAsync).toHaveBeenCalledWith(
      TASK_TIMER_BUS_EVENT.STOPPED,
      expect.objectContaining({
        userId: user.id,
        projectId: project.id,
        source: TIMER_STOP_SOURCE.SERVER,
      }),
    )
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

  test('announces to those people that the timer is gone, with no entry', async () => {
    const { user, task } = seed()

    await service.announceDiscarded([{ userId: user.id, taskId: task.id }])

    expect(bus.emitAsync).toHaveBeenCalledWith(TASK_TIMER_BUS_EVENT.DISCARDED, {
      userId: user.id,
      taskId: task.id,
    })
  })
})
