import type { TaskTemplate } from '@atrium/shared'
import type { TaskTemplateFormValues } from './task-template-form-values.types'
import type { TaskTemplateSubmitLabel } from './task-template-submit-label.types'

export interface TaskTemplateFormProps {
  template?: TaskTemplate
  submitLabel: TaskTemplateSubmitLabel
  onSubmit: (values: TaskTemplateFormValues) => Promise<unknown>
  onSuccess: () => void
}
