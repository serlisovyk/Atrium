import { useTranslation } from 'react-i18next'
import { LoadError, Spinner } from '@atrium/ui'
import { Form } from '@shared/forms'
import { CREATE_TASK_DEFAULT_VALUES } from '../../constants'
import { useCloseCreateTask, useCreateTask, useCreateTaskOptions } from '../../hooks'
import { createTaskFormSchema } from '../../schemas'
import type { CreateTaskDialogContentProps } from '../../types'
import { buildCreateTaskFields, getDefaultStatusId } from '../../utils'

export function CreateTaskDialogContent({
  projectKey,
}: CreateTaskDialogContentProps) {
  const { t } = useTranslation()

  const { statuses, assignees, isPending, isFailed, refetch } =
    useCreateTaskOptions(projectKey)

  const { create } = useCreateTask(projectKey)

  const close = useCloseCreateTask()

  if (isFailed) {
    return (
      <LoadError
        message={t('tasks.create.loadError')}
        retryLabel={t('common.retry')}
        onRetry={refetch}
      />
    )
  }

  if (isPending) return <Spinner label={t('tasks.create.loading')} />

  return (
    <Form
      schema={createTaskFormSchema}
      defaultValues={{
        ...CREATE_TASK_DEFAULT_VALUES,
        statusId: getDefaultStatusId(statuses),
      }}
      fields={buildCreateTaskFields(statuses, assignees)}
      submitLabel="tasks.create.submit"
      onSubmit={create}
      onSuccess={close}
    />
  )
}
