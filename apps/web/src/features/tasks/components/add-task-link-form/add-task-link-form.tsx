import { Form } from '@shared/forms'
import { TASK_LINK_DEFAULT_VALUES } from '../../constants'
import { useAddTaskLink } from '../../hooks'
import { taskLinkFormSchema } from '../../schemas'
import type { AddTaskLinkFormProps } from '../../types'

export function AddTaskLinkForm(props: AddTaskLinkFormProps) {
  const { fields, create } = useAddTaskLink(props)

  return (
    <Form
      schema={taskLinkFormSchema}
      defaultValues={TASK_LINK_DEFAULT_VALUES}
      fields={fields}
      submitLabel="tasks.links.submit"
      onSubmit={create}
      isResetOnSuccess
    />
  )
}
