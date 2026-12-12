import type { TaskTemplate } from '@atrium/shared'

export interface UpdateTaskTemplateFormProps {
  template: TaskTemplate
  onUpdated: () => void
}
