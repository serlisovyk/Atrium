import { LabelChip } from '@atrium/ui'
import type { LabelRowProps } from '../../types'
import { EditLabelControl } from '../edit-label-control'
import styles from './label-row.module.css'

export function LabelRow({ label, isReadOnly }: LabelRowProps) {
  const { name, color } = label

  return (
    <li className={styles.row}>
      <div className={styles.identity}>
        <LabelChip name={name} color={color} />
      </div>
      {!isReadOnly && (
        <div className={styles.actions}>
          <EditLabelControl label={label} />
        </div>
      )}
    </li>
  )
}
