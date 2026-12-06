import { useTranslation } from 'react-i18next'
import { Button, Dialog } from '@atrium/ui'
import type { MemberConfirmDialogProps } from '../../types'
import styles from './member-confirm-dialog.module.css'

export function MemberConfirmDialog(props: MemberConfirmDialogProps) {
  const { title, description, confirmLabel, isOpen, onConfirm, onClose } = props

  const { t } = useTranslation()

  const handleConfirm = () => {
    onConfirm()
    onClose()
  }

  return (
    <Dialog
      title={title}
      closeLabel={t('shell.close')}
      isOpen={isOpen}
      onClose={onClose}
    >
      <div className={styles.content}>
        <p>{description}</p>
        <div className={styles.buttons}>
          <Button variant="secondary" onClick={onClose}>
            {t('members.cancel')}
          </Button>
          <Button variant="primary" onClick={handleConfirm}>
            {confirmLabel}
          </Button>
        </div>
      </div>
    </Dialog>
  )
}
