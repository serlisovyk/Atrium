import { useTranslation } from 'react-i18next'
import { LoadError, Spinner } from '@atrium/ui'
import { Form } from '@shared/forms'
import { CREATE_TASK_DEFAULT_VALUES } from '../../constants'
import {
  useCloseCreateTask,
  useCreateTask,
  useCreateTaskStatusId,
  useTaskOptions,
} from '../../hooks'
import { createTaskFormSchema } from '../../schemas'
import type { CreateTaskDialogContentProps } from '../../types'
import { buildCreateTaskFields, getInitialStatusId } from '../../utils'

export function CreateTaskDialogContent({
  projectKey,
}: CreateTaskDialogContentProps) {
  const { t } = useTranslation()

  const { statuses, assignees, isPending, isFailed, refetch } =
    useTaskOptions(projectKey)

  const { create } = useCreateTask(projectKey)

  const close = useCloseCreateTask()
  const presetStatusId = useCreateTaskStatusId()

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
        statusId: getInitialStatusId(statuses, presetStatusId),
      }}
      fields={buildCreateTaskFields(statuses, assignees)}
      submitLabel="tasks.create.submit"
      onSubmit={create}
      onSuccess={close}
    />
  )
}
