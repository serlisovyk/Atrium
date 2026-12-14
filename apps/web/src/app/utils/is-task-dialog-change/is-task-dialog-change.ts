import type { LocationChange } from '@app/types'
import { TASK_DIALOG_PATH_PATTERN } from '../../constants'

export function isTaskDialogChange(change: LocationChange) {
  return [change.fromLocation, change.toLocation].some((location) =>
    TASK_DIALOG_PATH_PATTERN.test(location?.pathname ?? ''),
  )
}
