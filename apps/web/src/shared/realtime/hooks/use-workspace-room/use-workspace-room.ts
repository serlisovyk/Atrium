import { useEffect } from 'react'
import { SOCKET_EVENT } from '@atrium/shared'
import { keepRoomJoined } from '../../utils'

export function useWorkspaceRoom(workspaceId: string) {
  useEffect(() => {
    return keepRoomJoined(SOCKET_EVENT.JOIN_WORKSPACE, { workspaceId })
  }, [workspaceId])
}
