import type { LabelChipProps } from '../../types'
import styles from './label-chip.module.css'

export function LabelChip({ name, color }: LabelChipProps) {
  return (
    <span className={styles.chip}>
      <span className={styles.dot} data-color={color} aria-hidden="true" />
      <span className={styles.name}>{name}</span>
    </span>
  )
}
