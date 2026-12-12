import type { Sprint } from '@atrium/shared'

export interface CompleteSprintFormProps {
  projectKey: string
  sprint: Sprint
  openCount: number
  plannedSprints: readonly Sprint[]
  onCompleted: () => void
}
