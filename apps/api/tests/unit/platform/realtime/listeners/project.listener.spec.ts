import { describe, expect, test, vi } from 'vitest'
import { SOCKET_EVENT, type Project } from '@atrium/shared'
import { RealtimeService } from '@modules/platform/realtime'
import { ProjectListener } from '@modules/platform/realtime/listeners/project.listener'
import { createStub } from '@tests/support/fakes/create-stub'

const WORKSPACE_ID = 'workspace-1'

const PROJECT_ID = 'project-1'

const PROJECT: Project = {
  id: PROJECT_ID,
  name: 'Website',
  key: 'WEB',
  description: '',
  archivedAt: null,
  sprintsEnabled: false,
  iconUrl: null,
  createdAt: '2026-12-21T10:00:00.000Z',
  updatedAt: '2026-12-21T10:00:00.000Z',
}

function createListener() {
  const publishToWorkspace = vi.fn()

  const revokeProjectAccess = vi.fn()

  const listener = new ProjectListener(
    createStub(RealtimeService, {
      publishToWorkspace,
      revokeProjectAccess,
    }),
  )

  return { listener, publishToWorkspace, revokeProjectAccess }
}

describe('ProjectListener', () => {
  test.each([
    ['onCreated' as const, SOCKET_EVENT.PROJECT_CREATED],
    ['onUpdated' as const, SOCKET_EVENT.PROJECT_UPDATED],
    ['onArchived' as const, SOCKET_EVENT.PROJECT_ARCHIVED],
    ['onRestored' as const, SOCKET_EVENT.PROJECT_RESTORED],
  ])('%s sends the project to the workspace room', (handler, socketEvent) => {
    const { listener, publishToWorkspace } = createListener()

    listener[handler]({ workspaceId: WORKSPACE_ID, project: PROJECT })

    expect(publishToWorkspace).toHaveBeenCalledWith(WORKSPACE_ID, socketEvent, {
      project: PROJECT,
    })
  })

  test('tells the workspace about a deleted project and revokes the access to it', () => {
    const { listener, publishToWorkspace, revokeProjectAccess } = createListener()

    listener.onDeleted({
      workspaceId: WORKSPACE_ID,
      projectId: PROJECT_ID,
      userIds: ['user-1', 'user-2'],
      iconFileId: null,
    })

    expect(publishToWorkspace).toHaveBeenCalledWith(
      WORKSPACE_ID,
      SOCKET_EVENT.PROJECT_DELETED,
      { projectId: PROJECT_ID },
    )
    expect(revokeProjectAccess).toHaveBeenCalledWith(
      ['user-1', 'user-2'],
      WORKSPACE_ID,
      PROJECT_ID,
    )
  })
})
