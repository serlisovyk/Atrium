import { SORT_DIRECTION, tasksQuerySchema, type TaskSort } from '@atrium/shared'
import { getNextSort } from '../../utils'
import { useTaskListSearch } from '../use-task-list-search'

export function useTaskListSort() {
  const { search, change } = useTaskListSearch()

  const { sort, direction } = search

  const toggleSort = (column: TaskSort) => {
    change({ ...getNextSort({ sort, direction }, column), page: undefined })
  }

  const changeSortField = (field: string) => {
    const { success, data } = tasksQuerySchema.shape.sort.safeParse(field)

    if (!success || data === undefined) {
      change({ sort: undefined, direction: undefined, page: undefined })

      return
    }

    change({ sort: data, page: undefined })
  }

  const changeDirection = (nextDirection: string) => {
    const isDescending = nextDirection === SORT_DIRECTION.DESC

    change({
      direction: isDescending ? SORT_DIRECTION.DESC : undefined,
      page: undefined,
    })
  }

  return { sort, direction, toggleSort, changeSortField, changeDirection }
}
