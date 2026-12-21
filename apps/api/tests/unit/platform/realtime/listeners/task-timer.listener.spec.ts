import { describe, expect, test, vi } from 'vitest'
import { SOCKET_EVENT, type TimeEntry, type Timer } from '@atrium/shared'
import { RealtimeService } from '@modules/platform/realtime'
import { TaskTimerListener } from '@modules/platform/realtime/listeners/task-timer.listener'
import { TIMER_STOP_SOURCE } from '@modules/tracker/task-timers'
import { createStub } from '@tests/support/fakes/create-stub'

const USER_ID = 'user-1'

const PROJECT_ID = 'project-1'

const TASK_ID = 'task-1'

const ENTRY: TimeEntry = {
  id: 'entry-1',
  taskId: 'task-1',
  author: null,
  date: '2026-12-21',
  minutes: 30,
  note: '',
  createdAt: '2026-12-21T10:00:00.000Z',
  updatedAt: '2026-12-21T10:00:00.000Z',
}

function createListener() {
  const toUser = vi.fn()

  const publishToProject = vi.fn()

  const listener = new TaskTimerListener(
    createStub(RealtimeService, {
      toUser,
      publishToProject,
    }),
  )

  return { listener, toUser, publishToProject }
}

describe('TaskTimerListener', () => {
  test('tells the person that the timer started', () => {
    const { listener, toUser } = createListener()

    const timer: Timer = {
      id: 'timer-1',
      startedAt: '2026-12-21T10:00:00.000Z',
      date: '2026-12-21',
      task: {
        id: TASK_ID,
        number: 1,
        title: 'Task',
        projectId: PROJECT_ID,
        projectKey: 'WEB',
        workspaceSlug: 'team',
      },
    }

    listener.onStarted({ userId: USER_ID, timer })

    expect(toUser).toHaveBeenCalledWith(USER_ID, SOCKET_EVENT.TIMER_STARTED, {
      timer,
    })
  })

  test('a stop on request tells the person and the project room with the tab id', () => {
    const { listener, toUser, publishToProject } = createListener()

    listener.onStopped({
      userId: USER_ID,
      taskId: TASK_ID,
      projectId: PROJECT_ID,
      entry: ENTRY,
      source: TIMER_STOP_SOURCE.REQUEST,
    })

    expect(toUser).toHaveBeenCalledWith(USER_ID, SOCKET_EVENT.TIMER_STOPPED, {
      taskId: TASK_ID,
      entry: ENTRY,
    })
    expect(publishToProject).toHaveBeenCalledWith(
      PROJECT_ID,
      SOCKET_EVENT.TIME_ENTRY_CREATED,
      { projectId: PROJECT_ID, taskId: TASK_ID, entry: ENTRY },
    )
  })

  test('a stop by the server sends the entry to the project room with an explicit null origin', () => {
    const { listener, publishToProject } = createListener()

    listener.onStopped({
      userId: USER_ID,
      taskId: TASK_ID,
      projectId: PROJECT_ID,
      entry: ENTRY,
      source: TIMER_STOP_SOURCE.SERVER,
    })

    expect(publishToProject).toHaveBeenCalledWith(
      PROJECT_ID,
      SOCKET_EVENT.TIME_ENTRY_CREATED,
      { projectId: PROJECT_ID, taskId: TASK_ID, entry: ENTRY },
      null,
    )
  })

  test('a stop with no entry tells only the person', () => {
    const { listener, toUser, publishToProject } = createListener()

    listener.onStopped({
      userId: USER_ID,
      taskId: TASK_ID,
      projectId: PROJECT_ID,
      entry: null,
      source: TIMER_STOP_SOURCE.REQUEST,
    })

    expect(toUser).toHaveBeenCalledWith(USER_ID, SOCKET_EVENT.TIMER_STOPPED, {
      taskId: TASK_ID,
      entry: null,
    })
    expect(publishToProject).not.toHaveBeenCalled()
  })

  test('a discarded timer tells the person it is gone, with no entry', () => {
    const { listener, toUser } = createListener()

    listener.onDiscarded({ userId: USER_ID, taskId: TASK_ID })

    expect(toUser).toHaveBeenCalledWith(USER_ID, SOCKET_EVENT.TIMER_STOPPED, {
      taskId: TASK_ID,
      entry: null,
    })
  })
})
