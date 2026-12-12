import { useTranslation } from 'react-i18next'
import { Dialog } from '@atrium/ui'
import {
  useCloseCreateTask,
  useCreateTaskOpenCount,
  useIsCreateTaskOpen,
} from '../../hooks'
import type { CreateTaskDialogProps } from '../../types'
import { CreateTaskDialogContent } from '../create-task-dialog-content'

export function CreateTaskDialog({ projectKey, hasSprints }: CreateTaskDialogProps) {
  const { t } = useTranslation()

  const isOpen = useIsCreateTaskOpen()
  const close = useCloseCreateTask()
  const openCount = useCreateTaskOpenCount()

  return (
    <Dialog
      title={t('tasks.create.title')}
      size="wide"
      closeLabel={t('shell.close')}
      isOpen={isOpen}
      onClose={close}
    >
      <CreateTaskDialogContent
        key={openCount}
        projectKey={projectKey}
        hasSprints={hasSprints}
      />
    </Dialog>
  )
}
