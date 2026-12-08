import type { StatusSwatchProps } from '../../types'
import styles from './status-swatch.module.css'

export function StatusSwatch({ color }: StatusSwatchProps) {
  return <span className={styles.swatch} data-color={color} aria-hidden="true" />
}
