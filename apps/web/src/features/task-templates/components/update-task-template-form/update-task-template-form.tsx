import { useUpdateTaskTemplate } from '../../hooks'
import type { UpdateTaskTemplateFormProps } from '../../types'
import { TaskTemplateForm } from '../task-template-form'

export function UpdateTaskTemplateForm({
  template,
  onUpdated,
}: UpdateTaskTemplateFormProps) {
  const { update } = useUpdateTaskTemplate(template.id)

  return (
    <TaskTemplateForm
      template={template}
      submitLabel="taskTemplates.update.submit"
      onSubmit={update}
      onSuccess={onUpdated}
    />
  )
}
