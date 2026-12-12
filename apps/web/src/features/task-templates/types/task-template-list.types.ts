import type { Label, TaskTemplate } from '@atrium/shared'

export interface TaskTemplateListProps {
  templates: readonly TaskTemplate[]
  labels: readonly Label[]
  isReadOnly: boolean
}
