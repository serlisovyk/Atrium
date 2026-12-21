import { describe, expect, test, vi } from 'vitest'
import { WORKSPACE_ROLE } from '@atrium/shared'
import { RealtimeService } from '@modules/platform/realtime'
import { MemberListener } from '@modules/platform/realtime/listeners/member.listener'
import { createStub } from '@tests/support/fakes/create-stub'

function createListener() {
  const calls: string[] = []

  const publishResync = vi.fn((projectId: string) =>
    calls.push(`resync ${projectId}`),
  )

  const revokeWorkspaceAccess = vi.fn(() => calls.push('revoke'))

  const listener = new MemberListener(
    createStub(RealtimeService, {
      publishResync,
      revokeWorkspaceAccess,
    }),
  )

  return { listener, calls, revokeWorkspaceAccess }
}

const CHANGED = {
  workspaceId: 'workspace-1',
  userId: 'user-1',
  role: WORKSPACE_ROLE.MEMBER,
  resyncProjectIds: ['project-1'],
  isAccessRevoked: false,
  projectIds: [],
}

describe('MemberListener', () => {
  test('resyncs the projects of a role change and revokes nothing', () => {
    const { listener, calls, revokeWorkspaceAccess } = createListener()

    listener.onRoleChanged(CHANGED)

    expect(calls).toEqual(['resync project-1'])
    expect(revokeWorkspaceAccess).not.toHaveBeenCalled()
  })

  test('revokes the workspace after the resync when the member became a guest', () => {
    const { listener, calls, revokeWorkspaceAccess } = createListener()

    listener.onRoleChanged({
      ...CHANGED,
      isAccessRevoked: true,
      projectIds: ['project-1', 'project-2'],
    })

    expect(calls).toEqual(['resync project-1', 'revoke'])
    expect(revokeWorkspaceAccess).toHaveBeenCalledWith(['user-1'], 'workspace-1', [
      'project-1',
      'project-2',
    ])
  })

  test('resyncs, then revokes the workspace of a removed member', () => {
    const { listener, calls, revokeWorkspaceAccess } = createListener()

    listener.onRemoved({
      workspaceId: 'workspace-1',
      userId: 'user-1',
      actorId: 'user-2',
      resyncProjectIds: ['project-1', 'project-2'],
      projectIds: ['project-1'],
    })

    expect(calls).toEqual(['resync project-1', 'resync project-2', 'revoke'])
    expect(revokeWorkspaceAccess).toHaveBeenCalledWith(['user-1'], 'workspace-1', [
      'project-1',
    ])
  })
})
