import { SOCKET_CONNECT_EVENT } from '../../constants'
import { socket } from '../../socket'

export function keepRoomJoined(event: string, request: object) {
  const join = () => {
    socket.emit(event, request)
  }

  if (socket.connected) join()

  socket.on(SOCKET_CONNECT_EVENT, join)

  return () => {
    socket.off(SOCKET_CONNECT_EVENT, join)
  }
}
