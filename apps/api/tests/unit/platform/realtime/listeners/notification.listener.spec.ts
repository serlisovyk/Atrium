import { describe, expect, test, vi } from 'vitest'
import { NOTIFICATION_TYPE, SOCKET_EVENT } from '@atrium/shared'
import type { RealtimeService } from '@modules/platform/realtime'
import { NotificationListener } from '@modules/platform/realtime/listeners/notification.listener'

describe('NotificationListener', () => {
  test('sends the id and the type to the room of the recipient, nothing else', () => {
    const toUser = vi.fn()

    const listener = new NotificationListener({
      toUser,
    } as unknown as RealtimeService)

    listener.onCreated({
      id: 'notification-1',
      userId: 'user-1',
      type: NOTIFICATION_TYPE.TASK_COMMENTED,
    })

    expect(toUser).toHaveBeenCalledExactlyOnceWith(
      'user-1',
      SOCKET_EVENT.NOTIFICATION_CREATED,
      { id: 'notification-1', type: NOTIFICATION_TYPE.TASK_COMMENTED },
    )
  })
})
