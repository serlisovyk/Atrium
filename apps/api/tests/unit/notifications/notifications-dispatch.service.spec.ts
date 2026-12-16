import { beforeEach, describe, expect, test, vi } from 'vitest'
import { NOTIFICATION_TYPE, WORKSPACE_ROLE } from '@atrium/shared'
import type { NotificationsService } from '@modules/notifications'
import { NotificationsDispatchService } from '@modules/notifications/notifications-dispatch.service'
import type { TasksReadService } from '@modules/tracker/tasks'
import type { WorkspaceAccessService } from '@modules/workspaces/access'

const publish = vi.fn()

const findNotificationTarget = vi.fn()

const findProjectViewerIds = vi.fn()

const findEditorIds = vi.fn()

const TARGET = {
  id: 'task',
  projectId: 'project',
  assigneeId: 'assignee',
  creatorId: 'creator',
  project: { workspaceId: 'workspace' },
}

const SCOPE = { workspaceId: 'workspace', projectId: 'project', taskId: 'task' }

function createService() {
  return new NotificationsDispatchService(
    { publish } as unknown as NotificationsService,
    { findNotificationTarget } as unknown as TasksReadService,
    { findProjectViewerIds, findEditorIds } as unknown as WorkspaceAccessService,
  )
}

function published() {
  return publish.mock.calls.flatMap(([inputs]) => inputs as { userId: string }[])
}

beforeEach(() => {
  vi.clearAllMocks()
  findNotificationTarget.mockResolvedValue(TARGET)
  findProjectViewerIds.mockResolvedValue(['assignee', 'creator', 'actor', 'other'])
  findEditorIds.mockResolvedValue(['owner', 'admin'])
  publish.mockResolvedValue(undefined)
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

  test('a comment goes to the assignee and the creator, not to its author', async () => {
    await createService().notifyTaskCommented({
      taskId: 'task',
      actorId: 'creator',
      commentId: 'comment',
    })

    expect(published()).toEqual([
      expect.objectContaining({
        userId: 'assignee',
        type: NOTIFICATION_TYPE.TASK_COMMENTED,
        data: { commentId: 'comment' },
      }),
    ])
  })

  test('a person who is the assignee and the creator gets one notification', async () => {
    findNotificationTarget.mockResolvedValue({ ...TARGET, creatorId: 'assignee' })

    await createService().notifyTaskStatusChanged({
      taskId: 'task',
      actorId: 'actor',
      statusId: 'done',
    })

    expect(published().map(({ userId }) => userId)).toEqual(['assignee'])
    expect(published()[0]).toMatchObject({ data: { statusId: 'done' } })
  })

  test('a task without an assignee tells only the creator', async () => {
    findNotificationTarget.mockResolvedValue({ ...TARGET, assigneeId: null })

    await createService().notifyTaskCommented({
      taskId: 'task',
      actorId: 'actor',
      commentId: 'comment',
    })

    expect(published().map(({ userId }) => userId)).toEqual(['creator'])
  })

  test('a creator who lost access to the project is dropped, the assignee stays', async () => {
    findProjectViewerIds.mockResolvedValue(['assignee'])

    await createService().notifyTaskCommented({
      taskId: 'task',
      actorId: 'actor',
      commentId: 'comment',
    })

    expect(published().map(({ userId }) => userId)).toEqual(['assignee'])
  })

  test('a task that is gone or in the trash makes nothing', async () => {
    findNotificationTarget.mockResolvedValue(null)

    await createService().notifyTaskCommented({
      taskId: 'task',
      actorId: 'actor',
      commentId: 'comment',
    })

    expect(findNotificationTarget).toHaveBeenCalledWith('task')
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
