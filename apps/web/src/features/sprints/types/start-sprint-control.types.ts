import type { Sprint } from '@atrium/shared'

export interface StartSprintControlProps {
  projectKey: string
  sprint: Sprint
  today: string
  isBlocked: boolean
  blockedHintId: string
}
