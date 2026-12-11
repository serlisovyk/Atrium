import { SORT_DIRECTION, type TaskSort } from '@atrium/shared'
import type { TaskListSort } from '../../types'

export function getNextSort(current: TaskListSort, column: TaskSort): TaskListSort {
  const { sort, direction } = current

  if (sort !== column) return { sort: column, direction: undefined }

  if (direction === SORT_DIRECTION.DESC) {
    return { sort: undefined, direction: undefined }
  }

  return { sort: column, direction: SORT_DIRECTION.DESC }
}
