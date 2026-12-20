import { describe, expect, test, vi } from 'vitest'
import { SOCKET_EVENT, type TimeEntry, type Timer } from '@atrium/shared'
import type { RealtimeService } from '@modules/platform/realtime'
import { TaskTimerListener } from '@modules/platform/realtime/listeners/task-timer.listener'
import { TIMER_STOP_SOURCE } from '@modules/tracker/task-timers'

const USER_ID = 'user-1'

const PROJECT_ID = 'project-1'

const TASK_ID = 'task-1'

const ENTRY = { id: 'entry-1' } as TimeEntry

function createListener() {
  const toUser = vi.fn()

  const toProject = vi.fn()

  const publishToProject = vi.fn()

  const listener = new TaskTimerListener({
    toUser,
    toProject,
    publishToProject,
  } as unknown as RealtimeService)

  return { listener, toUser, toProject, publishToProject }
}

describe('TaskTimerListener', () => {
  test('tells the person that the timer started', () => {
    const { listener, toUser } = createListener()

    const timer = { id: 'timer-1' } as Timer

    listener.onStarted({ userId: USER_ID, timer })

    expect(toUser).toHaveBeenCalledWith(USER_ID, SOCKET_EVENT.TIMER_STARTED, {
      timer,
    })
  })

  test('a stop on request tells the person and the project room with the tab id', () => {
    const { listener, toUser, publishToProject, toProject } = createListener()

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
    expect(toProject).not.toHaveBeenCalled()
  })

  test('a stop by the server sends the entry to the project room with no origin', () => {
    const { listener, toProject, publishToProject } = createListener()

    listener.onStopped({
      userId: USER_ID,
      taskId: TASK_ID,
      projectId: PROJECT_ID,
      entry: ENTRY,
      source: TIMER_STOP_SOURCE.SERVER,
    })

    expect(toProject).toHaveBeenCalledWith(
      PROJECT_ID,
      SOCKET_EVENT.TIME_ENTRY_CREATED,
      { originId: null, projectId: PROJECT_ID, taskId: TASK_ID, entry: ENTRY },
    )
    expect(publishToProject).not.toHaveBeenCalled()
  })

  test('a stop with no entry tells only the person', () => {
    const { listener, toUser, toProject, publishToProject } = createListener()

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
    expect(toProject).not.toHaveBeenCalled()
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
