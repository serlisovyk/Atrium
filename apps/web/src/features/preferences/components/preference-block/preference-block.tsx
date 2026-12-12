import { useId, type ReactNode } from 'react'
import styles from './preference-block.module.css'

interface PreferenceBlockProps {
  label: string
  children: ReactNode
}

export function PreferenceBlock({ label, children }: PreferenceBlockProps) {
  const captionId = useId()

  return (
    <div role="group" aria-labelledby={captionId} className={styles.block}>
      <span id={captionId} className={styles.caption}>
        {label}
      </span>
      {children}
    </div>
  )
}
