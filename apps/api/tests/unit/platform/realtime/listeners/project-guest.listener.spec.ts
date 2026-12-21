import { describe, expect, test, vi } from 'vitest'
import { RealtimeService } from '@modules/platform/realtime'
import { ProjectGuestListener } from '@modules/platform/realtime/listeners/project-guest.listener'
import { createStub } from '@tests/support/fakes/create-stub'

describe('ProjectGuestListener', () => {
  test('resyncs the projects the guest was cleared from, then revokes the project', () => {
    const calls: string[] = []

    const publishResync = vi.fn((projectId: string) =>
      calls.push(`resync ${projectId}`),
    )

    const revokeProjectAccess = vi.fn(() => calls.push('revoke'))

    const listener = new ProjectGuestListener(
      createStub(RealtimeService, {
        publishResync,
        revokeProjectAccess,
      }),
    )

    listener.onRemoved({
      workspaceId: 'workspace-1',
      projectId: 'project-1',
      userId: 'user-1',
      resyncProjectIds: ['project-1', 'project-2'],
    })

    expect(calls).toEqual(['resync project-1', 'resync project-2', 'revoke'])
    expect(revokeProjectAccess).toHaveBeenCalledWith(
      ['user-1'],
      'workspace-1',
      'project-1',
    )
  })
})
