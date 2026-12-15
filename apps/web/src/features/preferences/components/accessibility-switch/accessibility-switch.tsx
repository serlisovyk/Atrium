import { useId } from 'react'
import { ICON_STROKE_WIDTH } from '@atrium/ui'
import type { AccessibilitySwitchProps } from '../../types'
import styles from './accessibility-switch.module.css'

export function AccessibilitySwitch(props: AccessibilitySwitchProps) {
  const { icon: Icon, label, hint, isChecked, onChange } = props

  const labelId = useId()
  const hintId = useId()

  return (
    <label className={styles.row}>
      <Icon
        className={styles.icon}
        strokeWidth={ICON_STROKE_WIDTH}
        aria-hidden="true"
      />
      <span className={styles.text}>
        <span id={labelId} className={styles.label}>
          {label}
        </span>
        <span id={hintId} className={styles.hint}>
          {hint}
        </span>
      </span>
      <input
        type="checkbox"
        role="switch"
        className={styles.input}
        checked={isChecked}
        aria-labelledby={labelId}
        aria-describedby={hintId}
        onChange={(event) => onChange(event.target.checked)}
      />
    </label>
  )
}
