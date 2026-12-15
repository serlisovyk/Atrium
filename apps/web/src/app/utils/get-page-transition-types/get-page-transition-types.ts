import type { LocationChange } from '@app/types'
import { isMotionReduced } from '@shared/utils/is-motion-reduced'
import { PAGE_TRANSITION_TYPE } from '../../constants'
import { isPageChange } from '../is-page-change'
import { isTaskDialogChange } from '../is-task-dialog-change'

export function getPageTransitionTypes(change: LocationChange) {
  if (!isPageChange(change) || isTaskDialogChange(change) || isMotionReduced()) {
    return false
  }

  return [PAGE_TRANSITION_TYPE]
}
