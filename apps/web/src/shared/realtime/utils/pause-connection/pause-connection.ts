import { socket } from '../../socket'

export function pauseConnection() {
  socket.disconnect()
}
