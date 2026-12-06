import type { LoadErrorProps } from '../../types'
import { Button } from '../button'
import styles from './load-error.module.css'

export function LoadError({ message, retryLabel, onRetry }: LoadErrorProps) {
  return (
    <div className={styles.loadError}>
      <p role="alert">{message}</p>
      <Button variant="secondary" onClick={onRetry}>
        {retryLabel}
      </Button>
    </div>
  )
}
