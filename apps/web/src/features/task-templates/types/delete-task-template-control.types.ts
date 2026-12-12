import type { TaskTemplate } from '@atrium/shared'

export interface DeleteTaskTemplateControlProps {
  template: TaskTemplate
  onDelete: () => void
}
