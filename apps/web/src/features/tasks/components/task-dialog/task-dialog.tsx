import { useTranslation } from 'react-i18next'
import { Dialog } from '@atrium/ui'
import { useTaskDialog } from '../../hooks'
import type { TaskDialogProps } from '../../types'
import { ParentTaskLink } from '../parent-task-link'
import { TaskDialogContent } from '../task-dialog-content'

export function TaskDialog({ isArchived, hasSprints }: TaskDialogProps) {
  const { t } = useTranslation()

  const { task, parent, projectKey, isPending, isFailed, retry, close } =
    useTaskDialog()

  return (
    <Dialog
      title={task?.key ?? t('tasks.dialog.title')}
      size="wide"
      headerContent={
        parent && <ParentTaskLink parent={parent} projectKey={projectKey} />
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
