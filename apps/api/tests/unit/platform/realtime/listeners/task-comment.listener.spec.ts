import { describe, expect, test, vi } from 'vitest'
import { SOCKET_EVENT, type TaskComment } from '@atrium/shared'
import { RealtimeService } from '@modules/platform/realtime'
import { TaskCommentListener } from '@modules/platform/realtime/listeners/task-comment.listener'
import { createStub } from '@tests/support/fakes/create-stub'

const PROJECT_ID = 'project-1'

const TASK_ID = 'task-1'

const COMMENT: TaskComment = {
  id: 'comment-1',
  taskId: 'task-1',
  authorId: 'user-1',
  body: 'Done',
  createdAt: '2026-12-21T10:00:00.000Z',
  editedAt: null,
}

function createListener() {
  const publishToProject = vi.fn()

  const listener = new TaskCommentListener(
    createStub(RealtimeService, {
      publishToProject,
    }),
  )

  return { listener, publishToProject }
}

describe('TaskCommentListener', () => {
  test.each([
    ['onCreated' as const, SOCKET_EVENT.COMMENT_CREATED],
    ['onUpdated' as const, SOCKET_EVENT.COMMENT_UPDATED],
  ])('%s sends the comment to the project room', (handler, socketEvent) => {
    const { listener, publishToProject } = createListener()

    listener[handler]({ projectId: PROJECT_ID, taskId: TASK_ID, comment: COMMENT })

    expect(publishToProject).toHaveBeenCalledWith(PROJECT_ID, socketEvent, {
      projectId: PROJECT_ID,
      taskId: TASK_ID,
      comment: COMMENT,
    })
  })

  test('sends the id of a deleted comment', () => {
    const { listener, publishToProject } = createListener()

    listener.onDeleted({ projectId: PROJECT_ID, taskId: TASK_ID, commentId: 'c' })

    expect(publishToProject).toHaveBeenCalledWith(
      PROJECT_ID,
      SOCKET_EVENT.COMMENT_DELETED,
      { projectId: PROJECT_ID, taskId: TASK_ID, commentId: 'c' },
    )
  })
})
