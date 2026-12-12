import type { Sprint } from '@atrium/shared'

export interface CompleteSprintControlProps {
  projectKey: string
  sprint: Sprint
  openCount: number
  plannedSprints: readonly Sprint[]
  onCompleted?: () => void
}
