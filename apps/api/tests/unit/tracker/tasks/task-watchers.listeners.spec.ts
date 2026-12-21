import { beforeEach, describe, expect, test, vi } from 'vitest'
import { TaskWatchersService } from '@modules/tracker/tasks/watchers'
import { TaskWatchersCommentListener } from '@modules/tracker/tasks/watchers/listeners/task-comment.listener'
import { TaskWatchersTaskListener } from '@modules/tracker/tasks/watchers/listeners/task.listener'
import { PROJECT_KEY } from '@tests/support/constants'
import { buildTask } from '@tests/support/fakes/build-task'
import { buildTaskComment } from '@tests/support/fakes/build-task-comment'
import { createStub } from '@tests/support/fakes/create-stub'

const autoWatch = vi.fn()

const service = createStub(TaskWatchersService, { autoWatch })

const PRIOR = { actorId: 'actor', priorStatusId: 'status', priorAssigneeId: 'bob' }

function taskOf(assigneeId: string | null) {
  return buildTask({ creatorId: 'creator', assigneeId })
}

function changeOf(
  assigneeId: string | null,
  priorAssigneeId: string | null = PRIOR.priorAssigneeId,
) {
  return {
    projectId: 'project',
    key: PROJECT_KEY,
    parentIds: [],
    movedSubtasks: 0,
    beforeId: null,
    afterId: null,
    task: taskOf(assigneeId),
    ...PRIOR,
    priorAssigneeId,
  }
}

beforeEach(() => vi.clearAllMocks())

describe('TaskWatchersTaskListener', () => {
  test('a created task is watched by its creator and its assignee', async () => {
    await new TaskWatchersTaskListener(service).onCreated({
      projectId: 'project',
      key: PROJECT_KEY,
      parentIds: [],
      task: taskOf('bob'),
    })

    expect(autoWatch).toHaveBeenCalledExactlyOnceWith('task', ['creator', 'bob'])
  })

  test('a created task without an assignee is watched by its creator alone', async () => {
    await new TaskWatchersTaskListener(service).onCreated({
      projectId: 'project',
      key: PROJECT_KEY,
      parentIds: [],
      task: taskOf(null),
    })

    expect(autoWatch).toHaveBeenCalledExactlyOnceWith('task', ['creator', null])
  })

  test.each(['onUpdated', 'onMoved'] as const)(
    'a new assignee of a task changed by %s is watched',
    async (handler) => {
      await new TaskWatchersTaskListener(service)[handler](changeOf('carol'))

      expect(autoWatch).toHaveBeenCalledExactlyOnceWith('task', ['carol'])
    },
  )

  test.each(['onUpdated', 'onMoved'] as const)(
    'nobody is added when %s leaves the assignee as it was',
    async (handler) => {
      await new TaskWatchersTaskListener(service)[handler](changeOf('bob'))
      await new TaskWatchersTaskListener(service)[handler](changeOf(null, null))

      expect(autoWatch).not.toHaveBeenCalled()
    },
  )
})

describe('TaskWatchersCommentListener', () => {
  test('the author of a comment is watching the task', async () => {
    await new TaskWatchersCommentListener(service).onCreated({
      projectId: 'project',
      taskId: 'task',
      comment: buildTaskComment(),
    })

    expect(autoWatch).toHaveBeenCalledExactlyOnceWith('task', ['author'])
  })

  test('the people a comment mentions watch the task', async () => {
    await new TaskWatchersCommentListener(service).onMentioned({
      projectId: 'project',
      taskId: 'task',
      commentId: 'comment',
      authorId: 'author',
      editedAt: null,
      userIds: ['bob', 'carol'],
    })

    expect(autoWatch).toHaveBeenCalledExactlyOnceWith('task', ['bob', 'carol'])
  })
})
