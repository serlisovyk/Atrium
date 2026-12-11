import { useEffect } from 'react'
import { SOCKET_EVENT } from '@atrium/shared'
import { keepRoomJoined } from '../../utils'

export function useProjectRooms(projectIds: readonly string[]) {
  useEffect(() => {
    const leaveRooms = projectIds.map((projectId) =>
      keepRoomJoined(
        SOCKET_EVENT.JOIN_PROJECT,
        { projectId },
        SOCKET_EVENT.LEAVE_PROJECT,
      ),
    )

    return () => leaveRooms.forEach((leaveRoom) => leaveRoom())
  }, [projectIds])
}
