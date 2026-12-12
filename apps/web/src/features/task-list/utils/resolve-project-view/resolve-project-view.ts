import { PROJECT_VIEW } from '@shared/constants'
import type { ProjectView, TaskListSearch } from '../../types'

export function resolveProjectView(
  requested: TaskListSearch['view'],
  hasBacklog: boolean,
): ProjectView {
  const view = requested ?? PROJECT_VIEW.BOARD

  const isMissing = view === PROJECT_VIEW.BACKLOG && !hasBacklog

  if (isMissing) return PROJECT_VIEW.BOARD

  return view
}
