import { useTranslation } from 'react-i18next'
import { Form } from '@shared/forms'
import { useCompleteSprint } from '../../hooks'
import { completeSprintFormSchema } from '../../schemas'
import type { CompleteSprintFormProps } from '../../types'
import { buildCompleteSprintFields } from '../../utils'
import styles from './complete-sprint-form.module.css'

export function CompleteSprintForm(props: CompleteSprintFormProps) {
  const { projectKey, sprint, openCount, plannedSprints, onCompleted } = props

  const { t } = useTranslation()

  const { complete } = useCompleteSprint(projectKey, sprint)

  const hasOpenTasks = openCount > 0

  const fields = hasOpenTasks ? buildCompleteSprintFields(plannedSprints) : []

  const summaryKey = hasOpenTasks
    ? 'sprints.complete.open'
    : 'sprints.complete.allDone'

  return (
    <>
      <p className={styles.summary}>{t(summaryKey, { value: openCount })}</p>
      <Form
        schema={completeSprintFormSchema}
        defaultValues={{ moveTo: '' }}
        fields={fields}
        submitLabel="sprints.complete.submit"
        onSubmit={complete}
        onSuccess={onCompleted}
      />
    </>
  )
}
