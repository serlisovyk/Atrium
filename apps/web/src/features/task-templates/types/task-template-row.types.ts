import type { Label, TaskTemplate } from '@atrium/shared'

export interface TaskTemplateRowProps {
  template: TaskTemplate
  labels: readonly Label[]
  isReadOnly: boolean
  onDelete: () => void
}
