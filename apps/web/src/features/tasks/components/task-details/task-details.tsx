import { useTranslation } from 'react-i18next'
import { LoadError } from '@atrium/ui'
import { Form } from '@shared/forms'
import { useTaskDetails } from '../../hooks'
import { taskFormSchema } from '../../schemas'
import type { TaskDetailsProps } from '../../types'
import { DeleteTaskButton } from '../delete-task-button'
import { ParentTaskLink } from '../parent-task-link'
import { TaskDialogSkeleton } from '../task-dialog-skeleton'
import { TaskLabels } from '../task-labels'
import { TaskSubtasks } from '../task-subtasks'
import styles from './task-details.module.css'

export function TaskDetails(props: TaskDetailsProps) {
  const { task, projectKey } = props

  const { t } = useTranslation()

  const {
    access,
    statuses,
    subtasks,
    parent,
    defaultValues,
    fields,
    isPending,
    isFailed,
    refetch,
    update,
  } = useTaskDetails(props)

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
      <TaskLabels task={task} projectKey={projectKey} canEdit={access.canEdit} />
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
  )
}
