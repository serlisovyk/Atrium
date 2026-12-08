import { useTranslation } from 'react-i18next'
import { Dialog } from '@atrium/ui'
import { useTaskDialog } from '../../hooks'
import { TaskDialogContent } from '../task-dialog-content'

export function TaskDialog() {
  const { t } = useTranslation()

  const { task, isPending, isFailed, retry, close } = useTaskDialog()

  return (
    <Dialog
      title={task?.key ?? t('tasks.dialog.title')}
      closeLabel={t('shell.close')}
      isOpen
      onClose={close}
    >
      <TaskDialogContent
        task={task}
        isPending={isPending}
        isFailed={isFailed}
        onRetry={retry}
      />
    </Dialog>
  )
}
