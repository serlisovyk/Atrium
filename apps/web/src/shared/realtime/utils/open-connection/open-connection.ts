import { matchQuery, type Query, type QueryClient } from '@tanstack/react-query'
import { refreshAccessToken } from '@shared/api'
import { API_QUERY_KEYS } from '@shared/config'
import {
  OFFLINE_DELAY_MS,
  SERVER_DISCONNECT_REASON,
  SOCKET_CONNECT_ERROR_EVENT,
  SOCKET_CONNECT_EVENT,
  SOCKET_DISCONNECT_EVENT,
} from '../../constants'
import { useRealtimeStore } from '../../realtime-store'
import { socket } from '../../socket'
import { isUnauthorizedError } from '../is-unauthorized-error'

function isDataQuery(query: Query) {
  return !matchQuery({ queryKey: API_QUERY_KEYS.SESSION }, query)
}

export function openConnection(queryClient: QueryClient) {
  const { setOffline } = useRealtimeStore.getState()

  let isClosed = false
  let isLost = false
  let hasRefreshed = false
  let offlineTimer: ReturnType<typeof setTimeout> | undefined

  const markLost = () => {
    isLost = true
    offlineTimer ??= setTimeout(() => setOffline(true), OFFLINE_DELAY_MS)
  }

  const handleConnect = () => {
    clearTimeout(offlineTimer)
    offlineTimer = undefined
    hasRefreshed = false
    setOffline(false)

    if (!isLost) return

    isLost = false
    void queryClient.invalidateQueries({ predicate: isDataQuery })
  }

  const handleDisconnect = (reason: string) => {
    markLost()

    if (reason === SERVER_DISCONNECT_REASON) socket.connect()
  }

  const handleConnectError = (error: unknown) => {
    markLost()

    if (!isUnauthorizedError(error) || hasRefreshed) return

    hasRefreshed = true

    void refreshAccessToken()
      .then(() => {
        if (!isClosed) socket.connect()
      })
      .catch(() => undefined)
  }

  socket.on(SOCKET_CONNECT_EVENT, handleConnect)
  socket.on(SOCKET_DISCONNECT_EVENT, handleDisconnect)
  socket.on(SOCKET_CONNECT_ERROR_EVENT, handleConnectError)
  socket.connect()

  return () => {
    isClosed = true
    clearTimeout(offlineTimer)
    setOffline(false)
    socket.off(SOCKET_CONNECT_EVENT, handleConnect)
    socket.off(SOCKET_DISCONNECT_EVENT, handleDisconnect)
    socket.off(SOCKET_CONNECT_ERROR_EVENT, handleConnectError)
    socket.disconnect()
  }
}
