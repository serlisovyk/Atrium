import { describe, expect, test, vi } from 'vitest'
import { RealtimeService } from '@modules/platform/realtime'
import { WorkspaceListener } from '@modules/platform/realtime/listeners/workspace.listener'
import { createStub } from '@tests/support/fakes/create-stub'

describe('WorkspaceListener', () => {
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
