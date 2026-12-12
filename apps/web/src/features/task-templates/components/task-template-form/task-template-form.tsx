import { useTranslation } from 'react-i18next'
import { LoadError, Spinner } from '@atrium/ui'
import { Form } from '@shared/forms'
import { useEstimateUnits } from '@features/tasks'
import { CREATE_TASK_TEMPLATE_DEFAULT_VALUES } from '../../constants'
import { useTaskTemplateFormOptions } from '../../hooks'
import { taskTemplateFormSchema } from '../../schemas'
import type { TaskTemplateFormProps } from '../../types'
import { buildTaskTemplateFields, toTaskTemplateFormValues } from '../../utils'

export function TaskTemplateForm(props: TaskTemplateFormProps) {
  const { template, submitLabel, onSubmit, onSuccess } = props

  const { t } = useTranslation()

  const units = useEstimateUnits()

  const { labels, hasPoints, isPending, isFailed, refetch } =
    useTaskTemplateFormOptions()

  if (isFailed) {
    return (
      <LoadError
        message={t('labels.loadError')}
        retryLabel={t('common.retry')}
        onRetry={refetch}
      />
    )
  }

  if (isPending || labels === undefined) {
    return <Spinner label={t('labels.loading')} />
  }

  return (
    <Form
      schema={taskTemplateFormSchema}
      defaultValues={
        template
          ? toTaskTemplateFormValues(template, units, labels)
          : CREATE_TASK_TEMPLATE_DEFAULT_VALUES
      }
      fields={buildTaskTemplateFields(labels, hasPoints, units)}
      submitLabel={submitLabel}
      onSubmit={onSubmit}
      onSuccess={onSuccess}
    />
  )
}
