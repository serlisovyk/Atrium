import { describe, expect, test, vi } from 'vitest'
import type { RealtimeService } from '@modules/platform/realtime'
import { SessionListener } from '@modules/platform/realtime/listeners/session.listener'

describe('SessionListener', () => {
  test('cuts the sockets of the user whose sessions ended', () => {
    const disconnectUser = vi.fn()

    const listener = new SessionListener({
      disconnectUser,
    } as unknown as RealtimeService)

    listener.onEnded({ userId: 'user-1' })

    expect(disconnectUser).toHaveBeenCalledWith('user-1')
  })
})
