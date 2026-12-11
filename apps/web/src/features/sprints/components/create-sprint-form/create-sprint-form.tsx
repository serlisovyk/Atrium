import { Form } from '@shared/forms'
import { CREATE_SPRINT_DEFAULT_VALUES, SPRINT_FORM_FIELDS } from '../../constants'
import { useCreateSprint } from '../../hooks'
import { sprintFormSchema } from '../../schemas'
import type { CreateSprintFormProps } from '../../types'

export function CreateSprintForm({ projectKey, onCreated }: CreateSprintFormProps) {
  const { create } = useCreateSprint(projectKey)

  return (
    <Form
      schema={sprintFormSchema}
      defaultValues={CREATE_SPRINT_DEFAULT_VALUES}
      fields={SPRINT_FORM_FIELDS}
      submitLabel="sprints.create.submit"
      onSubmit={create}
      onSuccess={onCreated}
    />
  )
}
