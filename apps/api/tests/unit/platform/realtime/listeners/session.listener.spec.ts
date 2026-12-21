import { describe, expect, test, vi } from 'vitest'
import { RealtimeService } from '@modules/platform/realtime'
import { SessionListener } from '@modules/platform/realtime/listeners/session.listener'
import { createStub } from '@tests/support/fakes/create-stub'

describe('SessionListener', () => {
  test('cuts the sockets of the user whose sessions ended', () => {
    const disconnectUser = vi.fn()

    const listener = new SessionListener(
      createStub(RealtimeService, {
        disconnectUser,
      }),
    )

    listener.onEnded({ userId: 'user-1' })

    expect(disconnectUser).toHaveBeenCalledWith('user-1')
  })
})
