import type { Sprint } from '@atrium/shared'

export interface UpdateSprintFormProps {
  projectKey: string
  sprint: Sprint
  onUpdated: () => void
}
