import { PROJECT_VIEW } from '../../constants'
import type { ProjectView } from '../../types'
import { useTaskListSearch } from '../use-task-list-search'

export function useProjectView() {
  const { search, change } = useTaskListSearch()

  const view = search.view ?? PROJECT_VIEW.BOARD

  const changeView = (nextView: ProjectView) => {
    if (nextView === PROJECT_VIEW.BOARD) {
      change({ view: undefined })

      return
    }

    change({ view: PROJECT_VIEW.LIST })
  }

  return { view, changeView }
}
