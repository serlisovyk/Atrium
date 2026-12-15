import type { TextSizeCardProps } from '../../types'
import styles from './text-size-card.module.css'

export function TextSizeCard(props: TextSizeCardProps) {
  const { name, size, label, percent, isChecked, onSelect } = props

  return (
    <label className={styles.card}>
      <input
        type="radio"
        name={name}
        value={size}
        checked={isChecked}
        className={styles.input}
        onChange={onSelect}
      />
      <span className={styles.letter} data-size={size} aria-hidden="true">
        A
      </span>
      <span className={styles.label}>{label}</span>
      <span className={styles.percent}>{`${percent}%`}</span>
    </label>
  )
}
