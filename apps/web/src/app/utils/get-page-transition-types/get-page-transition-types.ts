import { REDUCED_MOTION_QUERY } from '@features/preferences'
import type { LocationChange } from '@app/types'
import { PAGE_TRANSITION_TYPE } from '../../constants'
import { isPageChange } from '../is-page-change'
import { isTaskDialogChange } from '../is-task-dialog-change'

export function getPageTransitionTypes(change: LocationChange) {
  if (
    !isPageChange(change) ||
    isTaskDialogChange(change) ||
    window.matchMedia(REDUCED_MOTION_QUERY).matches
  ) {
    return false
  }

  return [PAGE_TRANSITION_TYPE]
}
