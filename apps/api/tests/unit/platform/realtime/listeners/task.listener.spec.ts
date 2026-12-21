import { beforeEach, describe, expect, test, vi } from 'vitest'
import { SOCKET_EVENT } from '@atrium/shared'
import { RealtimeService } from '@modules/platform/realtime'
import { TaskListener } from '@modules/platform/realtime/listeners/task.listener'
import { TasksReadService } from '@modules/tracker/tasks'
import { PROJECT_KEY } from '@tests/support/constants'
import { buildTask } from '@tests/support/fakes/build-task'
import { createStub } from '@tests/support/fakes/create-stub'

const PROJECT_ID = 'project-1'

const PRIOR = { actorId: 'actor', priorStatusId: 'status', priorAssigneeId: null }

function task(id: string, key = PROJECT_KEY) {
  return buildTask({ id, key })
}

const calls: unknown[][] = []

const publishToProject = vi.fn((...args: unknown[]) =>
  calls.push(['project', ...args]),
)

const publishResync = vi.fn((...args: unknown[]) => calls.push(['resync', ...args]))

const presentInProject = vi.fn((key: string, _projectId: string, taskId: string) =>
  Promise.resolve(taskId === 'gone' ? null : task(taskId, key)),
)

function createListener() {
  return new TaskListener(
    createStub(RealtimeService, { publishToProject, publishResync }),
    createStub(TasksReadService, { presentInProject }),
  )
}

beforeEach(() => {
  calls.length = 0
  vi.clearAllMocks()
})

describe('TaskListener', () => {
  test('sends a created task, then the update of each parent', async () => {
    await createListener().onCreated({
      projectId: PROJECT_ID,
      key: PROJECT_KEY,
      task: task('a'),
      parentIds: ['p1', 'gone', 'p2'],
    })

    expect(calls).toEqual([
      [
        'project',
        PROJECT_ID,
        SOCKET_EVENT.TASK_CREATED,
        { projectId: PROJECT_ID, task: task('a') },
      ],
      [
        'project',
        PROJECT_ID,
        SOCKET_EVENT.TASK_UPDATED,
        {
          projectId: PROJECT_ID,
          task: task('p1', PROJECT_KEY),
        },
      ],
      [
        'project',
        PROJECT_ID,
        SOCKET_EVENT.TASK_UPDATED,
        {
          projectId: PROJECT_ID,
          task: task('p2', PROJECT_KEY),
        },
      ],
    ])
  })

  test('asks for a resync between an updated task and its parents when subtasks moved', async () => {
    await createListener().onUpdated({
      projectId: PROJECT_ID,
      key: PROJECT_KEY,
      task: task('a'),
      parentIds: ['p1'],
      movedSubtasks: 2,
      ...PRIOR,
    })

    expect(calls.map(([kind, , event]) => [kind, event])).toEqual([
      ['project', SOCKET_EVENT.TASK_UPDATED],
      ['resync', undefined],
      ['project', SOCKET_EVENT.TASK_UPDATED],
    ])
    expect(publishResync).toHaveBeenCalledWith(PROJECT_ID)
  })

  test('asks for no resync when no subtask moved', async () => {
    await createListener().onUpdated({
      projectId: PROJECT_ID,
      key: PROJECT_KEY,
      task: task('a'),
      parentIds: [],
      movedSubtasks: 0,
      ...PRIOR,
    })

    expect(publishResync).not.toHaveBeenCalled()
  })

  test('sends a moved task with its neighbours', async () => {
    await createListener().onMoved({
      projectId: PROJECT_ID,
      key: PROJECT_KEY,
      task: task('a'),
      beforeId: 'b',
      afterId: null,
      parentIds: [],
      ...PRIOR,
    })

    expect(calls).toEqual([
      [
        'project',
        PROJECT_ID,
        SOCKET_EVENT.TASK_MOVED,
        { projectId: PROJECT_ID, task: task('a'), beforeId: 'b', afterId: null },
      ],
    ])
  })

  test('sends a deletion with its subtasks, then the update of the parent', async () => {
    await createListener().onDeleted({
      projectId: PROJECT_ID,
      key: PROJECT_KEY,
      taskId: 'a',
      subtaskIds: ['s1'],
      parentIds: ['p1'],
    })

    expect(calls.map(([, , event, payload]) => [event, payload])).toEqual([
      [
        SOCKET_EVENT.TASK_DELETED,
        { projectId: PROJECT_ID, taskId: 'a', subtaskIds: ['s1'] },
      ],
      [
        SOCKET_EVENT.TASK_UPDATED,
        {
          projectId: PROJECT_ID,
          task: task('p1', PROJECT_KEY),
        },
      ],
    ])
  })

  test.each([['onLinked' as const], ['onUnlinked' as const]])(
    '%s refreshes the source and then the target in their own projects',
    async (handler) => {
      await createListener()[handler]({
        source: { projectId: 'p-1', key: PROJECT_KEY, taskId: 'a' },
        target: { projectId: 'p-2', key: 'API', taskId: 'b' },
      })

      expect(calls).toEqual([
        [
          'project',
          'p-1',
          SOCKET_EVENT.TASK_UPDATED,
          {
            projectId: 'p-1',
            task: task('a', PROJECT_KEY),
          },
        ],
        [
          'project',
          'p-2',
          SOCKET_EVENT.TASK_UPDATED,
          { projectId: 'p-2', task: task('b', 'API') },
        ],
      ])
    },
  )

  test('sends nothing for a linked task that is gone', async () => {
    await createListener().onLinked({
      source: { projectId: 'p-1', key: PROJECT_KEY, taskId: 'gone' },
      target: { projectId: 'p-1', key: PROJECT_KEY, taskId: 'gone' },
    })

    expect(publishToProject).not.toHaveBeenCalled()
  })

  test('sends a restored task, a resync for its subtasks, then the parent', async () => {
    await createListener().onRestored({
      projectId: PROJECT_ID,
      key: PROJECT_KEY,
      task: task('a'),
      subtaskCount: 2,
      parentIds: ['p1'],
    })

    expect(calls.map(([kind, , event]) => [kind, event])).toEqual([
      ['project', SOCKET_EVENT.TASK_RESTORED],
      ['resync', undefined],
      ['project', SOCKET_EVENT.TASK_UPDATED],
    ])
  })

  test('asks for no resync when a restored task had no subtasks', async () => {
    await createListener().onRestored({
      projectId: PROJECT_ID,
      key: PROJECT_KEY,
      task: task('a'),
      subtaskCount: 0,
      parentIds: [],
    })

    expect(publishResync).not.toHaveBeenCalled()
  })

  test('tells the project the trash changed', () => {
    createListener().onPurged({ projectId: PROJECT_ID })

    expect(calls).toEqual([
      ['project', PROJECT_ID, SOCKET_EVENT.TRASH_CHANGED, { projectId: PROJECT_ID }],
    ])
  })
})
