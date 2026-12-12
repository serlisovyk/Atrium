import { useCreateTaskTemplate } from '../../hooks'
import type { CreateTaskTemplateFormProps } from '../../types'
import { TaskTemplateForm } from '../task-template-form'

export function CreateTaskTemplateForm({ onCreated }: CreateTaskTemplateFormProps) {
  const { create } = useCreateTaskTemplate()

  return (
    <TaskTemplateForm
      submitLabel="taskTemplates.create.submit"
      onSubmit={create}
      onSuccess={onCreated}
    />
  )
}
