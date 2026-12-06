import { APP_NAME } from '@shared/constants'
import styles from './logo.module.css'

export function Logo() {
  return (
    <span className={styles.logo}>
      <svg className={styles.mark} viewBox="0 0 64 64" aria-hidden="true">
        <rect className={styles.tile} width="64" height="64" rx="14" />
        <path
          className={styles.walls}
          d="M14 14h36v36H14z M14 32h9 M41 32h9 M32 14v9 M32 41v9"
          fill="none"
          strokeWidth="4"
        />
        <rect className={styles.courtyard} x="25" y="25" width="14" height="14" />
      </svg>
      <span className={styles.name}>{APP_NAME}</span>
    </span>
  )
}
