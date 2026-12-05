import { X } from 'lucide-react'
import { ICON_STROKE_WIDTH } from '../../constants'
import type { DialogProps } from '../../types'
import { Button } from '../button'
import styles from './dialog.module.css'
import { useDialog } from './hooks'

export function Dialog(props: DialogProps) {
  const { title, closeLabel, isOpen, onClose, children } = props

  const { titleId, dialogRef, handleCloseClick } = useDialog(isOpen)

  return (
    <dialog
      ref={dialogRef}
      className={styles.dialog}
      aria-labelledby={titleId}
      onClose={onClose}
    >
      <header className={styles.header}>
        <h2 id={titleId} className={styles.title}>
          {title}
        </h2>
        <Button
          variant="ghost"
          className={styles.close}
          aria-label={closeLabel}
          onClick={handleCloseClick}
        >
          <X
            className={styles.closeIcon}
            strokeWidth={ICON_STROKE_WIDTH}
            aria-hidden="true"
          />
        </Button>
      </header>
      <div className={styles.body}>{isOpen && children}</div>
    </dialog>
  )
}
