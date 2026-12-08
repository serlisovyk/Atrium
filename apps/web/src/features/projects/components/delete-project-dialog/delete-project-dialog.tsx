import { useTranslation } from 'react-i18next'
import { Dialog } from '@atrium/ui'
import { DeleteProjectForm } from '../delete-project-form'
import { useProject } from '../../hooks'
import type { DeleteProjectDialogProps } from '../../types'
import styles from './delete-project-dialog.module.css'

export function DeleteProjectDialog({ isOpen, onClose }: DeleteProjectDialogProps) {
  const { t } = useTranslation()

  const { name } = useProject()

  return (
    <Dialog
      title={t('projects.delete.title')}
      closeLabel={t('shell.close')}
      isOpen={isOpen}
      onClose={onClose}
    >
      <div className={styles.content}>
        <p>{t('projects.delete.description', { name })}</p>
        <DeleteProjectForm />
      </div>
    </Dialog>
  )
}
