import { useId } from 'react'
import { useTranslation } from 'react-i18next'
import { Form, type FormFieldConfig } from '@shared/forms'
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
  buildNewTaskFields,
  focusTitleField,
  toTemplateTaskFormValues,
} from '../../utils'
import styles from './create-task-form.module.css'

export function CreateTaskForm(props: CreateTaskFormProps) {
  const { projectKey, template, statuses, assignees, labels } = props
  const { sprintOptions, statusId } = props

  const { t } = useTranslation()

  const units = useEstimateUnits()

  const prefixId = useId()

  const { create } = useCreateTask(projectKey)

  const { create: createFromTemplate } = useCreateTaskFromTemplate(projectKey)

  const close = useCloseCreateTask()

  const prefix = template?.titlePrefix

  const defaultValues = template
    ? toTemplateTaskFormValues(template, statusId, units, labels)
    : { ...TEMPLATE_TASK_DEFAULT_VALUES, statusId }

  const fields: readonly FormFieldConfig<TemplateTaskFormValues>[] =
    buildNewTaskFields(
      statuses,
      assignees,
      labels,
      sprintOptions,
      prefix ? prefixId : undefined,
      units,
    )

  const submit = (values: TemplateTaskFormValues) => {
    if (template) return createFromTemplate(template.id, values)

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
