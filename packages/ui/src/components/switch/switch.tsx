import { useId } from 'react'
import type { SwitchProps } from '../../types'
import styles from './switch.module.css'

export function Switch(props: SwitchProps) {
  const { label, description, isChecked, onChange, isDisabled = false } = props

  const labelId = useId()
  const descriptionId = useId()

  return (
    <label className={styles.row}>
      <span className={styles.text}>
        <span id={labelId} className={styles.label}>
          {label}
        </span>
        {description && (
          <span id={descriptionId} className={styles.description}>
            {description}
          </span>
        )}
      </span>
      <input
        type="checkbox"
        role="switch"
        className={styles.input}
        checked={isChecked}
        disabled={isDisabled}
        aria-labelledby={labelId}
        aria-describedby={description ? descriptionId : undefined}
        onChange={(event) => onChange(event.target.checked)}
      />
    </label>
  )
}
