import { X } from 'lucide-react'
import { ICON_STROKE_WIDTH } from '../../constants'
import type { ToastProps } from '../../types'
import { Button } from '../button'
import { DEFAULT_TOAST_DURATION } from './constants'
import { useAutoClose } from './hooks'
import styles from './toast.module.css'

export function Toast(props: ToastProps) {
  const { message, closeLabel, duration = DEFAULT_TOAST_DURATION, onClose } = props

  useAutoClose(duration, onClose)

  return (
    <div role="status" className={styles.toast}>
      <p className={styles.message}>{message}</p>
      <Button
        variant="ghost"
        className={styles.close}
        aria-label={closeLabel}
        onClick={onClose}
      >
        <X
          className={styles.closeIcon}
          strokeWidth={ICON_STROKE_WIDTH}
          aria-hidden="true"
        />
      </Button>
    </div>
  )
}
