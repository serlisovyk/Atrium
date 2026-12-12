import type { ConfirmDialogProps } from '../../types'
import { Button } from '../button'
import { Dialog } from '../dialog'
import styles from './confirm-dialog.module.css'

export function ConfirmDialog(props: ConfirmDialogProps) {
  const {
    title,
    description,
    confirmLabel,
    cancelLabel,
    closeLabel,
    isOpen,
    onConfirm,
    onClose,
  } = props

  const handleConfirm = () => {
    onConfirm()
    onClose()
  }

  return (
    <Dialog
      title={title}
      size="narrow"
      closeLabel={closeLabel}
      isOpen={isOpen}
      onClose={onClose}
    >
      <div className={styles.content}>
        <p>{description}</p>
        <div className={styles.buttons}>
          <Button variant="secondary" data-autofocus onClick={onClose}>
            {cancelLabel}
          </Button>
          <Button variant="primary" onClick={handleConfirm}>
            {confirmLabel}
          </Button>
        </div>
      </div>
    </Dialog>
  )
}
