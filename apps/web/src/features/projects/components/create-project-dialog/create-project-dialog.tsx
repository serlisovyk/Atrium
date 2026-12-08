import { useTranslation } from 'react-i18next'
import { Dialog } from '@atrium/ui'
import { CreateProjectForm } from '../create-project-form'
import type { CreateProjectDialogProps } from '../../types'

export function CreateProjectDialog({ isOpen, onClose }: CreateProjectDialogProps) {
  const { t } = useTranslation()

  return (
    <Dialog
      title={t('projects.create.title')}
      closeLabel={t('shell.close')}
      isOpen={isOpen}
      onClose={onClose}
    >
      <CreateProjectForm onCreated={onClose} />
    </Dialog>
  )
}
