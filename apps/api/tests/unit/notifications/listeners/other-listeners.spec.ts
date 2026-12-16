import { beforeEach, describe, expect, test, vi } from 'vitest'
import { NOTIFICATION_TYPE, WORKSPACE_ROLE, type TaskComment } from '@atrium/shared'
import type {
  NotificationsQueueService,
  NotificationsService,
} from '@modules/notifications'
import { InviteNotificationsListener } from '@modules/notifications/listeners/invite.listener'
import { ProjectGuestNotificationsListener } from '@modules/notifications/listeners/project-guest.listener'
import { TaskCommentNotificationsListener } from '@modules/notifications/listeners/task-comment.listener'

const enqueue = vi.fn()

const queue = { enqueue } as unknown as NotificationsQueueService

beforeEach(() => vi.clearAllMocks())

describe('TaskCommentNotificationsListener', () => {
  test('queues a comment by its author, once per comment', () => {
    new TaskCommentNotificationsListener(queue).onCreated({
      projectId: 'project',
      taskId: 'task',
      comment: { id: 'comment', authorId: 'author' } as TaskComment,
    })

    expect(enqueue).toHaveBeenCalledExactlyOnceWith(
      NOTIFICATION_TYPE.TASK_COMMENTED,
      { taskId: 'task', actorId: 'author', commentId: 'comment' },
      ['comment'],
    )
  })
})

describe('ProjectGuestNotificationsListener', () => {
  function createListener() {
    return new ProjectGuestNotificationsListener(
      {} as unknown as NotificationsService,
      queue,
    )
  }

  test('queues an added guest with the time the guest was added', () => {
    createListener().onAdded({
      workspaceId: 'workspace',
      projectId: 'project',
      userId: 'guest',
      actorId: 'admin',
      addedAt: '2026-12-16T10:00:00.000Z',
    })

    expect(enqueue).toHaveBeenCalledExactlyOnceWith(
      NOTIFICATION_TYPE.PROJECT_GUEST_ADDED,
      {
        workspaceId: 'workspace',
        projectId: 'project',
        actorId: 'admin',
        userId: 'guest',
      },
      ['project', 'guest', Date.parse('2026-12-16T10:00:00.000Z')],
    )
  })
})

describe('InviteNotificationsListener', () => {
  test('queues an accepted invite once per invite and person', () => {
    new InviteNotificationsListener(queue).onAccepted({
      inviteId: 'invite',
      workspaceId: 'workspace',
      userId: 'joiner',
      role: WORKSPACE_ROLE.MEMBER,
    })

    expect(enqueue).toHaveBeenCalledExactlyOnceWith(
      NOTIFICATION_TYPE.INVITE_ACCEPTED,
      { workspaceId: 'workspace', userId: 'joiner', role: WORKSPACE_ROLE.MEMBER },
      ['invite', 'joiner'],
    )
  })
})
