import type { Sprint } from '@atrium/shared'

export interface StartSprintFormProps {
  projectKey: string
  sprint: Sprint
  today: string
  onStarted: () => void
}
