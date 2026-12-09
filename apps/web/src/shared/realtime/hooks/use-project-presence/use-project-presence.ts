import { useState } from 'react'
import type { PresenceUser } from '@atrium/shared'
import { NOBODY, PROJECT_PRESENCE_SUBSCRIPTIONS } from '../../constants'
import type { ProjectPresenceState } from '../../types'
import { useSocketEvents } from '../use-socket-events'

export function useProjectPresence(projectId: string): readonly PresenceUser[] {
  const [presence, setPresence] = useState<ProjectPresenceState>({
    projectId,
    users: NOBODY,
  })

  useSocketEvents(PROJECT_PRESENCE_SUBSCRIPTIONS, (event) => {
    if (event.projectId === projectId) {
      setPresence({ projectId, users: event.users })
    }
  })

  return presence.projectId === projectId ? presence.users : NOBODY
}
