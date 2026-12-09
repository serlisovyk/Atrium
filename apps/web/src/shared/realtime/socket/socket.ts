import { io } from 'socket.io-client'
import { SOCKET_PATH } from '@atrium/shared'
import { useAuthStore } from '@shared/session'

export const socket = io({
  path: SOCKET_PATH,
  autoConnect: false,
  auth: (callback) => {
    callback({ token: useAuthStore.getState().accessToken })
  },
})
