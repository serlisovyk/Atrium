import type { Member, Status, TaskTemplate } from '@atrium/shared'

export interface CreateTaskFormProps {
  projectKey: string
  template: TaskTemplate | undefined
  statuses: readonly Status[]
  assignees: readonly Member[]
  statusId: string
  hasSprints: boolean
}
