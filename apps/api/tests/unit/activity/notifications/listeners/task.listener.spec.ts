import { beforeEach, describe, expect, test, vi } from 'vitest'
import { NOTIFICATION_TYPE, type Task } from '@atrium/shared'
import { TaskNotificationsListener } from '@modules/activity/notifications/listeners/task.listener'
import { NotificationsQueueService } from '@modules/activity/notifications/queue'
import type { TaskPriorPayload } from '@modules/tracker/tasks'
import { PROJECT_KEY } from '@tests/support/constants'
import { buildTask } from '@tests/support/fakes/build-task'
import { createStub } from '@tests/support/fakes/create-stub'

const enqueue = vi.fn()

const UPDATED_AT = '2026-12-16T10:00:00.000Z'

const STAMP = Date.parse(UPDATED_AT)

const PRIOR: TaskPriorPayload = {
  actorId: 'actor',
  priorStatusId: 'todo',
  priorAssigneeId: null,
}

function task(change: Partial<Task> = {}) {
  return buildTask({ updatedAt: UPDATED_AT, statusId: 'todo', ...change })
}

function event(change: Partial<Task> = {}, prior: Partial<TaskPriorPayload> = {}) {
  return {
    projectId: 'project',
    key: PROJECT_KEY,
    parentIds: [],
    movedSubtasks: 0,
    beforeId: null,
    afterId: null,
    task: task(change),
    ...PRIOR,
    ...prior,
  }
}

function createListener() {
  return new TaskNotificationsListener(
    createStub(NotificationsQueueService, {
      enqueue,
    }),
  )
}

beforeEach(() => vi.clearAllMocks())

describe('TaskNotificationsListener', () => {
  test('a task created with an assignee queues the assignment by the creator', () => {
    createListener().onCreated(event({ assigneeId: 'bob' }))

    expect(enqueue).toHaveBeenCalledExactlyOnceWith(
      NOTIFICATION_TYPE.TASK_ASSIGNED,
      { taskId: 'task', actorId: 'creator', assigneeId: 'bob' },
      ['task', 'bob', STAMP],
    )
  })

  test('a task created without an assignee queues nothing', () => {
    createListener().onCreated(event())

    expect(enqueue).not.toHaveBeenCalled()
  })

  test('a new assignee queues the assignment by the actor of the edit', () => {
    createListener().onUpdated(event({ assigneeId: 'bob' }))

    expect(enqueue).toHaveBeenCalledExactlyOnceWith(
      NOTIFICATION_TYPE.TASK_ASSIGNED,
      { taskId: 'task', actorId: 'actor', assigneeId: 'bob' },
      ['task', 'bob', STAMP],
    )
  })

  test('an unchanged or cleared assignee queues nothing', () => {
    createListener().onUpdated(
      event({ assigneeId: 'bob' }, { priorAssigneeId: 'bob' }),
    )
    createListener().onUpdated(
      event({ assigneeId: null }, { priorAssigneeId: 'bob' }),
    )

    expect(enqueue).not.toHaveBeenCalled()
  })

  test('a new status queues the status change with the new status', () => {
    createListener().onUpdated(event({ statusId: 'done' }))

    expect(enqueue).toHaveBeenCalledExactlyOnceWith(
      NOTIFICATION_TYPE.TASK_STATUS_CHANGED,
      { taskId: 'task', actorId: 'actor', statusId: 'done' },
      ['task', STAMP],
    )
  })

  test('an edit of the assignee and the status together queues both', () => {
    createListener().onUpdated(event({ assigneeId: 'bob', statusId: 'done' }))

    expect(enqueue.mock.calls.map(([name]) => name)).toEqual([
      NOTIFICATION_TYPE.TASK_ASSIGNED,
      NOTIFICATION_TYPE.TASK_STATUS_CHANGED,
    ])
  })

  test('an edit of neither queues nothing', () => {
    createListener().onUpdated(event({ assigneeId: null }))

    expect(enqueue).not.toHaveBeenCalled()
  })

  test('a move to another column queues the status change, a move inside the column nothing', () => {
    createListener().onMoved(event({ statusId: 'done' }))
    createListener().onMoved(event())

    expect(enqueue).toHaveBeenCalledExactlyOnceWith(
      NOTIFICATION_TYPE.TASK_STATUS_CHANGED,
      { taskId: 'task', actorId: 'actor', statusId: 'done' },
      ['task', STAMP],
    )
  })
})
