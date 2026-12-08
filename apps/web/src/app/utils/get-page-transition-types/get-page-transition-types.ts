import { REDUCED_MOTION_QUERY } from '@features/preferences'
import type { LocationChange } from '@app/types'
import { PAGE_TRANSITION_TYPE, TASK_DIALOG_PATH_PATTERN } from '../../constants'

export function getPageTransitionTypes({
  fromLocation,
  toLocation,
  pathChanged,
}: LocationChange) {
  const isMoving = fromLocation !== undefined && pathChanged

  const isDialog = [fromLocation, toLocation].some((location) =>
    TASK_DIALOG_PATH_PATTERN.test(location?.pathname ?? ''),
  )

  if (!isMoving || isDialog || window.matchMedia(REDUCED_MOTION_QUERY).matches) {
    return false
  }

  return [PAGE_TRANSITION_TYPE]
}
