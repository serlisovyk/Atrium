import { Form } from '@shared/forms'
import { START_SPRINT_FORM_FIELDS } from '../../constants'
import { useStartSprint } from '../../hooks'
import { startSprintFormSchema } from '../../schemas'
import type { StartSprintFormProps } from '../../types'

export function StartSprintForm(props: StartSprintFormProps) {
  const { projectKey, sprint, today, onStarted } = props

  const { goal, startDate, endDate } = sprint

  const { start } = useStartSprint(projectKey, sprint)

  return (
    <Form
      schema={startSprintFormSchema}
      defaultValues={{
        goal,
        startDate: startDate ?? today,
        endDate: endDate ?? '',
      }}
      fields={START_SPRINT_FORM_FIELDS}
      submitLabel="sprints.start.submit"
      onSubmit={start}
      onSuccess={onStarted}
    />
  )
}
