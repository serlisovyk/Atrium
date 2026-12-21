import { beforeEach, describe, expect, test, vi } from 'vitest'
import { NOTIFICATION_TYPE, WORKSPACE_ROLE } from '@atrium/shared'
import { NotificationsService } from '@modules/activity/notifications'
import { NotificationPreferencesService } from '@modules/activity/notifications/preferences'
import { NotificationsDispatchService } from '@modules/activity/notifications/queue'
import { TasksReadService } from '@modules/tracker/tasks'
import { TaskWatchersService } from '@modules/tracker/tasks/watchers'
import { WorkspaceAccessService } from '@modules/workspaces/access'
import { createStub } from '@tests/support/fakes/create-stub'

const publish = vi.fn<NotificationsService['publish']>()

const findNotificationTarget = vi.fn()

const findProjectViewerIds = vi.fn()

const findEditorIds = vi.fn()

const findWatcherIds = vi.fn()

const findEnabledUserIds = vi.fn()

const TARGET = {
  id: 'task',
  projectId: 'project',
  project: { workspaceId: 'workspace' },
}

const SCOPE = { workspaceId: 'workspace', projectId: 'project', taskId: 'task' }

function createService() {
  return new NotificationsDispatchService(
    createStub(NotificationsService, { publish }),
    createStub(TasksReadService, { findNotificationTarget }),
    createStub(WorkspaceAccessService, { findProjectViewerIds, findEditorIds }),
    createStub(TaskWatchersService, { findWatcherIds }),
    createStub(NotificationPreferencesService, { findEnabledUserIds }),
  )
}

function published() {
  return publish.mock.calls.flatMap(([inputs]) => inputs)
}

beforeEach(() => {
  vi.clearAllMocks()
  findNotificationTarget.mockResolvedValue(TARGET)
  findProjectViewerIds.mockResolvedValue([
    'assignee',
    'creator',
    'actor',
    'other',
    'watcher',
  ])
  findEditorIds.mockResolvedValue(['owner', 'admin'])
  findWatcherIds.mockResolvedValue(['assignee', 'creator'])
  publish.mockResolvedValue(undefined)
  findEnabledUserIds.mockImplementation((_type: string, ids: string[]) =>
    Promise.resolve(ids),
  )
})

describe('NotificationsDispatchService, tasks', () => {
  test('an assignment goes to the assignee of the event, as the actor sees it', async () => {
    await createService().notifyTaskAssigned({
      taskId: 'task',
      actorId: 'actor',
      assigneeId: 'other',
    })

    expect(publish).toHaveBeenCalledExactlyOnceWith([
      {
        userId: 'other',
        type: NOTIFICATION_TYPE.TASK_ASSIGNED,
        actorId: 'actor',
        ...SCOPE,
        data: {},
      },
    ])
  })

  test('an assignee who made the assignment is not told, and nobody is asked who may see', async () => {
    await createService().notifyTaskAssigned({
      taskId: 'task',
      actorId: 'actor',
      assigneeId: 'actor',
    })

    expect(findProjectViewerIds).not.toHaveBeenCalled()
    expect(published()).toEqual([])
  })

  test('a person who cannot open the project is dropped: a guest of another project', async () => {
    findProjectViewerIds.mockResolvedValue(['creator'])

    await createService().notifyTaskAssigned({
      taskId: 'task',
      actorId: 'actor',
      assigneeId: 'stranger',
    })

    expect(findProjectViewerIds).toHaveBeenCalledWith('workspace', 'project')
    expect(published()).toEqual([])
  })

  test('a comment goes to the watchers of the task, not to its author', async () => {
    findWatcherIds.mockResolvedValue(['assignee', 'creator', 'watcher'])

    await createService().notifyTaskCommented({
      taskId: 'task',
      actorId: 'creator',
      commentId: 'comment',
      mentionedIds: [],
    })

    expect(findWatcherIds).toHaveBeenCalledWith('task')
    expect(published()).toEqual([
      expect.objectContaining({
        userId: 'assignee',
        type: NOTIFICATION_TYPE.TASK_COMMENTED,
        data: { commentId: 'comment' },
      }),
      expect.objectContaining({ userId: 'watcher' }),
    ])
  })

  test('a comment skips the watchers it mentions: they get the mention instead', async () => {
    findWatcherIds.mockResolvedValue(['assignee', 'creator', 'watcher'])

    await createService().notifyTaskCommented({
      taskId: 'task',
      actorId: 'actor',
      commentId: 'comment',
      mentionedIds: ['creator', 'stranger'],
    })

    expect(published().map(({ userId }) => userId)).toEqual(['assignee', 'watcher'])
  })

  test('a mention goes to the people mentioned who can open the project, not to the author', async () => {
    findProjectViewerIds.mockResolvedValue(['bob', 'actor', 'carol'])

    await createService().notifyCommentMention({
      taskId: 'task',
      actorId: 'actor',
      commentId: 'comment',
      userIds: ['bob', 'actor', 'carol', 'guest-of-another-project'],
    })

    expect(findWatcherIds).not.toHaveBeenCalled()
    expect(publish).toHaveBeenCalledExactlyOnceWith(
      ['bob', 'carol'].map((userId) => ({
        userId,
        type: NOTIFICATION_TYPE.COMMENT_MENTION,
        actorId: 'actor',
        ...SCOPE,
        data: { commentId: 'comment' },
      })),
    )
  })

  test('a mention of a task that is gone or in the trash makes nothing', async () => {
    findNotificationTarget.mockResolvedValue(null)

    await createService().notifyCommentMention({
      taskId: 'task',
      actorId: 'actor',
      commentId: 'comment',
      userIds: ['bob'],
    })

    expect(publish).not.toHaveBeenCalled()
  })

  test('a status change goes to the watchers except the one who changed it', async () => {
    findWatcherIds.mockResolvedValue(['assignee', 'actor', 'watcher'])

    await createService().notifyTaskStatusChanged({
      taskId: 'task',
      actorId: 'actor',
      statusId: 'done',
    })

    expect(published().map(({ userId }) => userId)).toEqual(['assignee', 'watcher'])
    expect(published()[0]).toMatchObject({
      type: NOTIFICATION_TYPE.TASK_STATUS_CHANGED,
      data: { statusId: 'done' },
    })
  })

  test('a task nobody watches makes nothing, and nobody is asked who may see', async () => {
    findWatcherIds.mockResolvedValue([])

    await createService().notifyTaskCommented({
      taskId: 'task',
      actorId: 'actor',
      commentId: 'comment',
      mentionedIds: [],
    })

    expect(findProjectViewerIds).not.toHaveBeenCalled()
    expect(published()).toEqual([])
  })

  test('a creator who lost access to the project is dropped, the assignee stays', async () => {
    findProjectViewerIds.mockResolvedValue(['assignee'])

    await createService().notifyTaskCommented({
      taskId: 'task',
      actorId: 'actor',
      commentId: 'comment',
      mentionedIds: [],
    })

    expect(published().map(({ userId }) => userId)).toEqual(['assignee'])
  })

  test('a task that is gone or in the trash makes nothing, and its watchers are not read', async () => {
    findNotificationTarget.mockResolvedValue(null)

    await createService().notifyTaskCommented({
      taskId: 'task',
      actorId: 'actor',
      commentId: 'comment',
      mentionedIds: [],
    })

    expect(findNotificationTarget).toHaveBeenCalledWith('task')
    expect(findWatcherIds).not.toHaveBeenCalled()
    expect(publish).not.toHaveBeenCalled()
  })
})

describe('NotificationsDispatchService, access', () => {
  test('an added guest is told, if they can still open the project', async () => {
    findProjectViewerIds.mockResolvedValue(['guest'])

    await createService().notifyProjectGuestAdded({
      workspaceId: 'workspace',
      projectId: 'project',
      actorId: 'admin',
      userId: 'guest',
    })

    expect(publish).toHaveBeenCalledExactlyOnceWith([
      {
        userId: 'guest',
        type: NOTIFICATION_TYPE.PROJECT_GUEST_ADDED,
        actorId: 'admin',
        workspaceId: 'workspace',
        projectId: 'project',
      },
    ])
  })

  test('a guest who was taken off the project again is not told', async () => {
    findProjectViewerIds.mockResolvedValue(['admin'])

    await createService().notifyProjectGuestAdded({
      workspaceId: 'workspace',
      projectId: 'project',
      actorId: 'admin',
      userId: 'guest',
    })

    expect(published()).toEqual([])
  })

  test('an accepted invite goes to the owners and admins, not to the person who joined', async () => {
    findEditorIds.mockResolvedValue(['owner', 'admin', 'joiner'])

    await createService().notifyInviteAccepted({
      workspaceId: 'workspace',
      userId: 'joiner',
      role: WORKSPACE_ROLE.ADMIN,
    })

    expect(findEditorIds).toHaveBeenCalledWith('workspace')
    expect(publish).toHaveBeenCalledExactlyOnceWith(
      ['owner', 'admin'].map((userId) => ({
        userId,
        type: NOTIFICATION_TYPE.INVITE_ACCEPTED,
        actorId: 'joiner',
        workspaceId: 'workspace',
        data: { role: WORKSPACE_ROLE.ADMIN },
      })),
    )
  })

  test('an accepted invite of a workspace with nobody to tell makes nothing', async () => {
    findEditorIds.mockResolvedValue(['joiner'])

    await createService().notifyInviteAccepted({
      workspaceId: 'workspace',
      userId: 'joiner',
      role: WORKSPACE_ROLE.MEMBER,
    })

    expect(published()).toEqual([])
  })
})

describe('NotificationsDispatchService, preferences', () => {
  function turnOff(type: string, ...userIds: string[]) {
    findEnabledUserIds.mockImplementation((asked: string, ids: string[]) =>
      Promise.resolve(
        asked === type ? ids.filter((id) => !userIds.includes(id)) : ids,
      ),
    )
  }

  test('a recipient who turned the type off is skipped and the others still get it', async () => {
    turnOff(NOTIFICATION_TYPE.TASK_STATUS_CHANGED, 'assignee')

    await createService().notifyTaskStatusChanged({
      taskId: 'task',
      actorId: 'actor',
      statusId: 'status',
    })

    expect(published().map(({ userId }) => userId)).toEqual(['creator'])
  })

  test('a type turned off does not hide a mention of the same person', async () => {
    turnOff(NOTIFICATION_TYPE.TASK_STATUS_CHANGED, 'other')

    await createService().notifyCommentMention({
      taskId: 'task',
      actorId: 'actor',
      commentId: 'comment',
      userIds: ['other'],
    })

    expect(published().map(({ userId }) => userId)).toEqual(['other'])
  })

  test('the type of the job is the one asked about', async () => {
    await createService().notifyTaskAssigned({
      taskId: 'task',
      actorId: 'actor',
      assigneeId: 'other',
    })

    expect(findEnabledUserIds).toHaveBeenCalledWith(
      NOTIFICATION_TYPE.TASK_ASSIGNED,
      ['other'],
    )
  })

  test('an admin type can be turned off too', async () => {
    turnOff(NOTIFICATION_TYPE.INVITE_ACCEPTED, 'owner')

    await createService().notifyInviteAccepted({
      workspaceId: 'workspace',
      userId: 'newcomer',
      role: WORKSPACE_ROLE.MEMBER,
    })

    expect(published().map(({ userId }) => userId)).toEqual(['admin'])
  })

  test('a guest added is not told to a person who turned it off', async () => {
    turnOff(NOTIFICATION_TYPE.PROJECT_GUEST_ADDED, 'creator')

    await createService().notifyProjectGuestAdded({
      workspaceId: 'workspace',
      projectId: 'project',
      actorId: 'actor',
      userId: 'creator',
    })

    expect(published()).toEqual([])
  })
})
