import { defaultDropAnimation } from '@dnd-kit/core'
import { useIsMotionReduced } from '@shared/hooks'

export function useDropAnimation() {
  const isReducedMotion = useIsMotionReduced()

  if (isReducedMotion) return null

  return defaultDropAnimation
}
