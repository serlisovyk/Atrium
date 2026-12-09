import type { LabelListProps } from '../../types'
import { LabelRow } from '../label-row'
import styles from './label-list.module.css'

export function LabelList({ labels, isReadOnly }: LabelListProps) {
  return (
    <ul className={styles.list}>
      {labels.map((label) => (
        <LabelRow key={label.id} label={label} isReadOnly={isReadOnly} />
      ))}
    </ul>
  )
}
