import { useSyncExternalStore } from 'react'
import { MILLISECONDS_PER_SECOND } from '../../constants'
import { formatElapsed, getElapsedSeconds, subscribeToTick } from '../../utils'

export function useTimerElapsed(startedAt: string) {
  const seconds = useSyncExternalStore(subscribeToTick, () => {
    return getElapsedSeconds(startedAt)
  })

  return formatElapsed(seconds * MILLISECONDS_PER_SECOND)
}
