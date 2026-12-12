import { useId } from 'react'
import { useTranslation } from 'react-i18next'
import { LoadError, Spinner } from '@atrium/ui'
import { Form, type FormFieldConfig } from '@shared/forms'
import { useLabelsQuery } from '@features/labels'
import { useWorkspace } from '@features/workspaces'
import { TEMPLATE_TASK_DEFAULT_VALUES } from '../../constants'
import {
  useCloseCreateTask,
  useCreateTask,
  useCreateTaskFromTemplate,
  useEstimateUnits,
} from '../../hooks'
import { templateTaskFormSchema } from '../../schemas'
import type { CreateTaskFormProps, TemplateTaskFormValues } from '../../types'
import {
  buildCreateTaskFields,
  buildTemplateTaskFields,
  focusTitleField,
  toTemplateTaskFormValues,
} from '../../utils'
import styles from './create-task-form.module.css'

export function CreateTaskForm(props: CreateTaskFormProps) {
  const { projectKey, template, statuses, assignees, statusId, hasSprints } = props

  const { t } = useTranslation()

  const { slug } = useWorkspace()

  const units = useEstimateUnits()

  const prefixId = useId()

  const { labels, isError, refetch } = useLabelsQuery(slug, projectKey)

  const { create } = useCreateTask(projectKey)

  const { create: createFromTemplate } = useCreateTaskFromTemplate(projectKey)

  const close = useCloseCreateTask()

  if (template && labels === undefined && isError) {
    return (
      <LoadError
        message={t('labels.loadError')}
        retryLabel={t('common.retry')}
        onRetry={() => void refetch()}
      />
    )
  }

  if (template && labels === undefined) {
    return <Spinner label={t('labels.loading')} />
  }

  const prefix = template?.titlePrefix

  const hasTemplate = template !== undefined && labels !== undefined

  const defaultValues = hasTemplate
    ? toTemplateTaskFormValues(template, statusId, units, labels)
    : { ...TEMPLATE_TASK_DEFAULT_VALUES, statusId }

  const fields: readonly FormFieldConfig<TemplateTaskFormValues>[] = hasTemplate
    ? buildTemplateTaskFields(
        statuses,
        assignees,
        labels,
        hasSprints,
        prefix ? prefixId : undefined,
        units,
      )
    : buildCreateTaskFields(statuses, assignees, units)

  const submit = (values: TemplateTaskFormValues) => {
    if (hasTemplate) return createFromTemplate(template.id, values)

    return create(values)
  }

  return (
    <>
      {prefix && (
        <p id={prefixId} className={styles.prefix}>
          {t('tasks.create.titlePrefix', { prefix })}
        </p>
      )}
      <Form
        schema={templateTaskFormSchema}
        defaultValues={defaultValues}
        fields={focusTitleField(fields)}
        submitLabel="tasks.create.submit"
        onSubmit={submit}
        onSuccess={close}
      />
    </>
  )
}
