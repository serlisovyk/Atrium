import { LabelChip } from '@atrium/ui'
import type { LabelRowProps } from '../../types'
import styles from './label-row.module.css'

export function LabelRow({ label }: LabelRowProps) {
  const { name, color } = label

  return (
    <li className={styles.row}>
      <div className={styles.identity}>
        <LabelChip name={name} color={color} />
      </div>
    </li>
  )
}
