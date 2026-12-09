import { useEffect } from 'react'
import { TAB_ID } from '@shared/api'
import { socket } from '../../socket'
import type { SocketSubscription } from '../../types'

export function useSocketEvents<Event extends object>(
  subscriptions: readonly SocketSubscription<Event>[],
  handler: (event: Event) => void,
) {
  useEffect(() => {
    const listeners = subscriptions.map(({ name, schema }) => {
      const listener = (payload: unknown) => {
        const { data: event } = schema.safeParse(payload)

        if (event === undefined) return

        if ('originId' in event && event.originId === TAB_ID) return

        handler(event)
      }

      socket.on(name, listener)

      return { name, listener }
    })

    return () => {
      listeners.forEach(({ name, listener }) => socket.off(name, listener))
    }
  }, [subscriptions, handler])
}
