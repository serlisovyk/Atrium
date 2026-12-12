import type { Sprint } from '@atrium/shared'
import type { BoardSprintScope } from './board-sprint-scope.types'

export interface BoardSprintHeaderProps {
  projectKey: string
  sprint: Sprint
  plannedSprints: readonly Sprint[]
  scope: BoardSprintScope
  today: string
  donePoints: number
  openCount: number
  canComplete: boolean
  onScopeChange: (scope: BoardSprintScope) => void
  onCompleted: () => void
}
