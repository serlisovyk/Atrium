import { Form } from '@shared/forms'
import { SPRINT_FORM_FIELDS } from '../../constants'
import { useUpdateSprint } from '../../hooks'
import { sprintFormSchema } from '../../schemas'
import type { UpdateSprintFormProps } from '../../types'

export function UpdateSprintForm(props: UpdateSprintFormProps) {
  const { projectKey, sprint, onUpdated } = props

  const { id, name, goal, startDate, endDate } = sprint

  const { update } = useUpdateSprint(projectKey, id)

  return (
    <Form
      schema={sprintFormSchema}
      defaultValues={{
        name,
        goal,
        startDate: startDate ?? '',
        endDate: endDate ?? '',
      }}
      fields={SPRINT_FORM_FIELDS}
      submitLabel="sprints.update.submit"
      onSubmit={update}
      onSuccess={onUpdated}
    />
  )
}
