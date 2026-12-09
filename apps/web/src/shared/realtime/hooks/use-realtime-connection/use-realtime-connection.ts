import { useQueryClient } from '@tanstack/react-query'
import { useEffect } from 'react'
import { useAccessToken } from '@shared/session'
import { openConnection } from '../../utils'

export function useRealtimeConnection(onSessionEnded: () => void) {
  const queryClient = useQueryClient()
  const accessToken = useAccessToken()

  const isSignedIn = accessToken !== null

  useEffect(() => {
    if (!isSignedIn) return

    return openConnection(queryClient, onSessionEnded)
  }, [isSignedIn, queryClient, onSessionEnded])
}
