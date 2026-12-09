import { useEffect } from 'react'
import { SOCKET_EVENT } from '@atrium/shared'
import { keepRoomJoined } from '../../utils'

export function useProjectRoom(projectId: string) {
  useEffect(() => {
    return keepRoomJoined(SOCKET_EVENT.JOIN_PROJECT, { projectId })
  }, [projectId])
}
