import { REDUCED_MOTION_QUERY } from '@features/preferences'
import type { LocationChange } from '@app/types'
import { PAGE_TRANSITION_TYPE } from '../../constants'

export function getPageTransitionTypes({
  fromLocation,
  pathChanged,
}: LocationChange) {
  const isMoving = fromLocation !== undefined && pathChanged

  if (!isMoving || window.matchMedia(REDUCED_MOTION_QUERY).matches) return false

  return [PAGE_TRANSITION_TYPE]
}
