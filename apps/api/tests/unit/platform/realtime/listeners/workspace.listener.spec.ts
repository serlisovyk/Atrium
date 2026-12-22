import { describe, expect, test, vi } from 'vitest'
import { SOCKET_EVENT } from '@atrium/shared'
import { RealtimeService } from '@modules/platform/realtime'
import { WorkspaceListener } from '@modules/platform/realtime/listeners/workspace.listener'
import { createStub } from '@tests/support/fakes/create-stub'

describe('WorkspaceListener', () => {
  test('sends a changed workspace to its room', () => {
    const publishToWorkspace = vi.fn()

    const listener = new WorkspaceListener(
      createStub(RealtimeService, {
        publishToWorkspace,
      }),
    )

    const workspace = {
      id: 'workspace-1',
      name: 'Team',
      slug: 'team',
      iconUrl: null,
      createdAt: '2026-12-22T10:00:00.000Z',
    }

    listener.onUpdated({ workspaceId: 'workspace-1', workspace })

    expect(publishToWorkspace).toHaveBeenCalledWith(
      'workspace-1',
      SOCKET_EVENT.WORKSPACE_UPDATED,
      { workspace },
    )
  })

  test('revokes the workspace and its projects for everyone who had them', () => {
    const revokeWorkspaceAccess = vi.fn()

    const listener = new WorkspaceListener(
      createStub(RealtimeService, {
        revokeWorkspaceAccess,
      }),
    )

    listener.onDeleted({
      workspaceId: 'workspace-1',
      userIds: ['user-1', 'user-2'],
      projectIds: ['project-1'],
    })

    expect(revokeWorkspaceAccess).toHaveBeenCalledWith(
      ['user-1', 'user-2'],
      'workspace-1',
      ['project-1'],
    )
  })
})
