import { defaultDropAnimation } from '@dnd-kit/core'
import { useSyncExternalStore } from 'react'
import { REDUCED_MOTION_QUERY } from '@features/preferences'

export function useDropAnimation() {
  const isReducedMotion = useSyncExternalStore(
    (onChange) => {
      const query = window.matchMedia(REDUCED_MOTION_QUERY)

      query.addEventListener('change', onChange)

      return () => query.removeEventListener('change', onChange)
    },
    () => window.matchMedia(REDUCED_MOTION_QUERY).matches,
  )

  if (isReducedMotion) return null

  return defaultDropAnimation
}
