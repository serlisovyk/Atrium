import { useTranslation } from 'react-i18next'
import { Dialog } from '@atrium/ui'
import { SaveTaskButton } from '@features/saved'
import { WatchTaskButton } from '@features/watching'
import { useTaskDialog } from '../../hooks'
import type { TaskDialogProps } from '../../types'
import { ParentTaskLink } from '../parent-task-link'
import { TaskDialogContent } from '../task-dialog-content'
import styles from './task-dialog.module.css'

export function TaskDialog({ isArchived, hasSprints }: TaskDialogProps) {
  const { t } = useTranslation()

  const { task, parent, projectKey, isPending, isFailed, retry, close } =
    useTaskDialog()

  return (
    <Dialog
      title={task?.key ?? t('tasks.dialog.title')}
      size="wide"
      headerContent={
        <div className={styles.header}>
          {parent && <ParentTaskLink parent={parent} projectKey={projectKey} />}
          {task && (
            <div className={styles.actions}>
              <WatchTaskButton task={task} projectKey={projectKey} />
              <SaveTaskButton task={task} projectKey={projectKey} />
            </div>
          )}
        </div>
      }
      closeLabel={t('shell.close')}
      isOpen
      onClose={close}
    >
      <TaskDialogContent
        task={task}
        projectKey={projectKey}
        isArchived={isArchived}
        hasSprints={hasSprints}
        isPending={isPending}
        isFailed={isFailed}
        onRetry={retry}
      />
    </Dialog>
  )
}
