import { REDUCED_MOTION_QUERY } from '@shared/constants'

export function isMotionReduced() {
  return (
    window.matchMedia(REDUCED_MOTION_QUERY).matches ||
    document.documentElement.dataset.motion === 'reduce'
  )
}
