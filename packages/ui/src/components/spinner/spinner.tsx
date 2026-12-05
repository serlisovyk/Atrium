import type { SpinnerProps } from '../../types'
import styles from './spinner.module.css'

export function Spinner({ label }: SpinnerProps) {
  return <span role="status" aria-label={label} className={styles.spinner} />
}
