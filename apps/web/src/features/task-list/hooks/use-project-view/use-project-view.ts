import { PROJECT_VIEW } from '@shared/constants'
import type { ProjectView } from '../../types'
import { resolveProjectView } from '../../utils'
import { useTaskListSearch } from '../use-task-list-search'

export function useProjectView(hasBacklog: boolean) {
  const { search, change } = useTaskListSearch()

  const view = resolveProjectView(search.view, hasBacklog)

  const changeView = (nextView: ProjectView) => {
    if (nextView === PROJECT_VIEW.BOARD) {
      change({ view: undefined, sprint: undefined })

      return
    }

    change({ view: nextView, sprint: undefined })
  }

  return { view, changeView }
}
