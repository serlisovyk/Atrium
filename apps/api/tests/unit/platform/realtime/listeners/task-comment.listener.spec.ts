import { describe, expect, test, vi } from 'vitest'
import { SOCKET_EVENT, type TaskComment } from '@atrium/shared'
import type { RealtimeService } from '@modules/platform/realtime'
import { TaskCommentListener } from '@modules/platform/realtime/listeners/task-comment.listener'

const PROJECT_ID = 'project-1'

const TASK_ID = 'task-1'

const COMMENT = { id: 'comment-1' } as TaskComment

function createListener() {
  const publishToProject = vi.fn()

  const listener = new TaskCommentListener({
    publishToProject,
  } as unknown as RealtimeService)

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
