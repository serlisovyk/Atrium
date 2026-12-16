import { X } from 'lucide-react'
import { ICON_STROKE_WIDTH } from '../../constants'
import type { DialogProps } from '../../types'
import { Button } from '../button'
import styles from './dialog.module.css'
import { useDialog } from './hooks'

export function Dialog(props: DialogProps) {
  const { title, size = 'medium', placement = 'center' } = props
  const { headerContent, closeLabel } = props
  const { isOpen, onClose, children } = props

  const {
    titleId,
    dialogRef,
    bodyRef,
    isBodyShown,
    handleCloseClick,
    handleClose,
    handleTransitionEnd,
  } = useDialog(isOpen, onClose)

  return (
    <dialog
      ref={dialogRef}
      className={styles.dialog}
      data-size={size}
      data-placement={placement}
      aria-labelledby={titleId}
      tabIndex={-1}
      onClose={handleClose}
      onTransitionEnd={handleTransitionEnd}
    >
      <header className={styles.header}>
        <h2 id={titleId} className={styles.title}>
          {title}
        </h2>
        {headerContent && (
          <div className={styles.headerContent}>{headerContent}</div>
        )}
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
      <div ref={bodyRef} className={styles.body}>
        {isBodyShown && children}
      </div>
    </dialog>
  )
}
