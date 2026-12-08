import { useTranslation } from 'react-i18next'
import { LoadError } from '@atrium/ui'
import { Form } from '@shared/forms'
import { useTaskDetails } from '../../hooks'
import { taskFormSchema } from '../../schemas'
import type { TaskDetailsProps } from '../../types'
import { TaskDialogSkeleton } from '../task-dialog-skeleton'

export function TaskDetails(props: TaskDetailsProps) {
  const { task } = props

  const { t } = useTranslation()

  const { defaultValues, fields, isPending, isFailed, refetch, update } =
    useTaskDetails(props)

  if (isFailed) {
    return (
      <LoadError
        message={t('tasks.create.loadError')}
        retryLabel={t('common.retry')}
        onRetry={refetch}
      />
    )
  }

  if (isPending) return <TaskDialogSkeleton />

  return (
<<<<<<< HEAD
    <Form
      key={task.updatedAt}
      schema={taskFormSchema}
      defaultValues={defaultValues}
      fields={fields}
      submitLabel="tasks.dialog.submit"
      onSubmit={update}
    />
=======
    <div className={styles.details}>
      {parent && <ParentTaskLink parent={parent} projectKey={projectKey} />}
      <Form
        key={task.id}
        schema={taskFormSchema}
        defaultValues={defaultValues}
        fields={fields}
        submitLabel="tasks.dialog.submit"
        onSubmit={update}
      />
      {task.parentId === null && (
        <TaskSubtasks
          task={task}
          projectKey={projectKey}
          subtasks={subtasks}
          statuses={statuses}
          canAdd={access.canAddSubtask}
        />
      )}
      {access.canDelete && (
        <DeleteTaskButton
          task={task}
          projectKey={projectKey}
          subtaskCount={subtasks.length}
        />
      )}
    </div>
>>>>>>> 9193aeb (fixup! feat: edit a task in its dialog)
  )
}
