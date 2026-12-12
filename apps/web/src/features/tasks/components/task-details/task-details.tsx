import { useTranslation } from 'react-i18next'
import { LoadError } from '@atrium/ui'
import { useTaskDetails } from '../../hooks'
import type { TaskDetailsProps } from '../../types'
import { DeleteTaskButton } from '../delete-task-button'
import { ParentTaskLink } from '../parent-task-link'
import { TaskDescription } from '../task-description'
import { TaskDialogSkeleton } from '../task-dialog-skeleton'
import { TaskLabels } from '../task-labels'
import { TaskProperty } from '../task-property'
import { TaskSubtasks } from '../task-subtasks'
import { TaskTitle } from '../task-title'
import styles from './task-details.module.css'

export function TaskDetails(props: TaskDetailsProps) {
  const { task, projectKey } = props

  const { t } = useTranslation()

  const {
    access,
    statuses,
    subtasks,
    parent,
    fields,
    isPending,
    isFailed,
    refetch,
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
      <TaskTitle task={task} projectKey={projectKey} canEdit={access.canEdit} />
      <div className={styles.properties}>
        {fields.map((field) => (
          <TaskProperty
            key={field.name}
            task={task}
            projectKey={projectKey}
            field={field}
          />
        ))}
      </div>
      <TaskDescription
        task={task}
        projectKey={projectKey}
        canEdit={access.canEdit}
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
