import { beforeEach, describe, expect, test, vi } from 'vitest'
import { NOTIFICATION_TYPE, WORKSPACE_ROLE } from '@atrium/shared'
import { NotificationsService } from '@modules/activity/notifications'
import { InviteNotificationsListener } from '@modules/activity/notifications/listeners/invite.listener'
import { ProjectGuestNotificationsListener } from '@modules/activity/notifications/listeners/project-guest.listener'
import { TaskCommentNotificationsListener } from '@modules/activity/notifications/listeners/task-comment.listener'
import { NotificationsQueueService } from '@modules/activity/notifications/queue'
import { buildTaskComment } from '@tests/support/fakes/build-task-comment'
import { createStub } from '@tests/support/fakes/create-stub'

const enqueue = vi.fn()

const queue = createStub(NotificationsQueueService, { enqueue })

const BOB = '0199a1b2-c3d4-7e5f-8a6b-7c8d9e0f1a2b'

const EVE = '0199a1b2-c3d4-7e5f-8a6b-7c8d9e0f1a2c'

beforeEach(() => vi.clearAllMocks())

describe('TaskCommentNotificationsListener', () => {
  test('queues a comment by its author, once per comment', () => {
    new TaskCommentNotificationsListener(queue).onCreated({
      projectId: 'project',
      taskId: 'task',
      comment: buildTaskComment({ body: 'Done' }),
    })

    expect(enqueue).toHaveBeenCalledExactlyOnceWith(
      NOTIFICATION_TYPE.TASK_COMMENTED,
      { taskId: 'task', actorId: 'author', commentId: 'comment', mentionedIds: [] },
      ['comment'],
    )
  })

  test('a comment tells the job whom it mentions, so that they are not told twice', () => {
    new TaskCommentNotificationsListener(queue).onCreated({
      projectId: 'project',
      taskId: 'task',
      comment: buildTaskComment({
        body: `@[Bob](user:${BOB}) and \`@[Eve](user:${EVE})\``,
      }),
    })

    expect(enqueue).toHaveBeenCalledExactlyOnceWith(
      NOTIFICATION_TYPE.TASK_COMMENTED,
      expect.objectContaining({ mentionedIds: [BOB] }),
      ['comment'],
    )
  })

  test('queues the mentions of a new comment once per comment', () => {
    new TaskCommentNotificationsListener(queue).onMentioned({
      projectId: 'project',
      taskId: 'task',
      commentId: 'comment',
      authorId: 'author',
      editedAt: null,
      userIds: [BOB],
    })

    expect(enqueue).toHaveBeenCalledExactlyOnceWith(
      NOTIFICATION_TYPE.COMMENT_MENTION,
      { taskId: 'task', actorId: 'author', commentId: 'comment', userIds: [BOB] },
      ['comment'],
    )
  })

  test('queues the mentions of an edit once per edit', () => {
    new TaskCommentNotificationsListener(queue).onMentioned({
      projectId: 'project',
      taskId: 'task',
      commentId: 'comment',
      authorId: 'author',
      editedAt: '2026-12-18T10:00:00.000Z',
      userIds: [BOB],
    })

    expect(enqueue).toHaveBeenCalledExactlyOnceWith(
      NOTIFICATION_TYPE.COMMENT_MENTION,
      expect.objectContaining({ userIds: [BOB] }),
      ['comment', Date.parse('2026-12-18T10:00:00.000Z')],
    )
  })
})

describe('ProjectGuestNotificationsListener', () => {
  function createListener() {
    return new ProjectGuestNotificationsListener(
      createStub(NotificationsService, {}),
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
