import type { Label, Member, Status, TaskTemplate } from '@atrium/shared'
import type { FormFieldSelectOption } from '@shared/forms'

export interface CreateTaskFormProps {
  projectKey: string
  template: TaskTemplate | undefined
  statuses: readonly Status[]
  assignees: readonly Member[]
  labels: readonly Label[]
  sprintOptions: readonly FormFieldSelectOption[] | undefined
  statusId: string
}
