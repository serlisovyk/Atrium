import { LabelChip } from '@atrium/ui'
import type { LabelRowProps } from '../../types'
import { DeleteLabelControl } from '../delete-label-control'
import { EditLabelControl } from '../edit-label-control'
import styles from './label-row.module.css'

export function LabelRow({ label, isReadOnly, onDelete }: LabelRowProps) {
  const { name, color } = label

  return (
    <li className={styles.row}>
      <div className={styles.identity}>
        <LabelChip name={name} color={color} />
      </div>
      {!isReadOnly && (
        <div className={styles.actions}>
          <EditLabelControl label={label} />
          <DeleteLabelControl label={label} onDelete={onDelete} />
        </div>
      )}
    </li>
  )
}
