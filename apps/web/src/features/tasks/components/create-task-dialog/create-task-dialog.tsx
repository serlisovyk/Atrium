import { useTranslation } from 'react-i18next'
import { Dialog } from '@atrium/ui'
import { useCloseCreateTask, useIsCreateTaskOpen } from '../../hooks'
import type { CreateTaskDialogProps } from '../../types'
import { CreateTaskDialogContent } from '../create-task-dialog-content'

export function CreateTaskDialog({ projectKey }: CreateTaskDialogProps) {
  const { t } = useTranslation()

  const isOpen = useIsCreateTaskOpen()
  const close = useCloseCreateTask()

  return (
    <Dialog
      title={t('tasks.create.title')}
      closeLabel={t('shell.close')}
      isOpen={isOpen}
      onClose={close}
    >
      <CreateTaskDialogContent projectKey={projectKey} />
    </Dialog>
  )
}
