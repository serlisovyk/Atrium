import { Form } from '@shared/forms'
import { SUBTASK_DEFAULT_VALUES, SUBTASK_FIELDS } from '../../constants'
import { useCreateSubtask } from '../../hooks'
import { subtaskFormSchema } from '../../schemas'
import type { AddSubtaskFormProps } from '../../types'

export function AddSubtaskForm(props: AddSubtaskFormProps) {
  const { create } = useCreateSubtask(props)

  return (
    <Form
      schema={subtaskFormSchema}
      defaultValues={SUBTASK_DEFAULT_VALUES}
      fields={SUBTASK_FIELDS}
      submitLabel="tasks.subtasks.submit"
      onSubmit={create}
      isResetOnSuccess
    />
  )
}
