import { useTranslation } from 'react-i18next'
import { Dialog } from '@atrium/ui'
import { useTaskDialog } from '../../hooks'
import type { TaskDialogProps } from '../../types'
import { TaskDialogContent } from '../task-dialog-content'

export function TaskDialog({ isArchived }: TaskDialogProps) {
  const { t } = useTranslation()

  const { task, projectKey, isPending, isFailed, retry, close } = useTaskDialog()

  return (
    <Dialog
      title={task?.key ?? t('tasks.dialog.title')}
      closeLabel={t('shell.close')}
      isOpen
      onClose={close}
    >
      <TaskDialogContent
        task={task}
        projectKey={projectKey}
        isArchived={isArchived}
        isPending={isPending}
        isFailed={isFailed}
        onRetry={retry}
      />
    </Dialog>
  )
}
