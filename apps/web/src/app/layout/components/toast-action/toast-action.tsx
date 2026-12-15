import { Button } from '@atrium/ui'
import type { ToastActionProps } from '@app/types'
import { useCloseToast } from '@shared/toast'
import styles from './toast-action.module.css'

export function ToastAction({ action }: ToastActionProps) {
  const closeToast = useCloseToast()

  const handleClick = () => {
    action.onClick()
    closeToast()
  }

  return (
    <Button variant="ghost" className={styles.action} onClick={handleClick}>
      {action.label}
    </Button>
  )
}
