import { useAuthStore } from '@shared/session'
import { socket } from '../../socket'

export function resumeConnection() {
  if (useAuthStore.getState().accessToken === null) return

  socket.connect()
}
