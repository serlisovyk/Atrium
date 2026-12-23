import { useTranslation } from 'react-i18next'
import { LoadError } from '@atrium/ui'
import { useTaskDetails } from '../../hooks'
import type { TaskDetailsProps } from '../../types'
import { TaskAttachmentsSection } from '../task-attachments-section'
import { TaskDescription } from '../task-description'
import { TaskDialogSkeleton } from '../task-dialog-skeleton'
import { TaskFeed } from '../task-feed'
import { TaskLinks } from '../task-links'
import { TaskProperties } from '../task-properties'
import { TaskSubtasks } from '../task-subtasks'
import { TaskTitle } from '../task-title'
import styles from './task-details.module.css'

export function TaskDetails(props: TaskDetailsProps) {
  const { task, projectKey, isArchived } = props

  const { t } = useTranslation()

  const { access, statuses, subtasks, fields, isPending, isFailed, refetch } =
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
    <div className={styles.details} tabIndex={-1} data-autofocus>
      <TaskTitle task={task} projectKey={projectKey} canEdit={access.canEdit} />
      <div className={styles.properties}>
        <TaskProperties
          task={task}
          projectKey={projectKey}
          isArchived={isArchived}
          access={access}
          fields={fields}
        />
      </div>
      <TaskDescription
        task={task}
        projectKey={projectKey}
        canEdit={access.canEdit}
      />
      <TaskAttachmentsSection
        task={task}
        projectKey={projectKey}
        isArchived={isArchived}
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
      <TaskLinks task={task} projectKey={projectKey} isArchived={isArchived} />
      <TaskFeed task={task} projectKey={projectKey} isArchived={isArchived} />
    </div>
  )
}
