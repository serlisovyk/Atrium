import { X } from 'lucide-react'
import { useEffect, useRef, type TransitionEvent } from 'react'
import { ICON_STROKE_WIDTH } from '../../constants'
import type { ToastProps } from '../../types'
import { hasTransition } from '../../utils/has-transition'
import { Button } from '../button'
import { DEFAULT_TOAST_DURATION } from './constants'
import { useAutoClose } from './hooks'
import styles from './toast.module.css'

export function Toast(props: ToastProps) {
  const {
    message,
    closeLabel,
    duration = DEFAULT_TOAST_DURATION,
    isOpen = true,
    onClose,
    onExited,
  } = props

  const toastRef = useRef<HTMLDivElement>(null)

  useAutoClose(duration, isOpen, onClose)

  useEffect(() => {
    const toast = toastRef.current

    if (!isOpen && toast && !hasTransition(toast)) onExited?.()
  }, [isOpen, onExited])

  const handleTransitionEnd = (event: TransitionEvent<HTMLDivElement>) => {
    if (event.target === event.currentTarget && event.currentTarget.hidden) {
      onExited?.()
    }
  }

  return (
    <div
      ref={toastRef}
      role="status"
      className={styles.toast}
      hidden={!isOpen}
      onTransitionEnd={handleTransitionEnd}
    >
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
