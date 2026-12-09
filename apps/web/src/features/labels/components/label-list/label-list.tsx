import { FormError } from '@shared/forms'
import { useDeleteLabel } from '../../hooks'
import type { LabelListProps } from '../../types'
import { LabelRow } from '../label-row'
import styles from './label-list.module.css'

export function LabelList({ labels, isReadOnly }: LabelListProps) {
  const { remove, isError } = useDeleteLabel()

  return (
    <>
      {isError && <FormError kind="GENERAL" />}
      <ul className={styles.list}>
        {labels.map((label) => (
          <LabelRow
            key={label.id}
            label={label}
            isReadOnly={isReadOnly}
            onDelete={() => remove(label.id)}
          />
        ))}
      </ul>
    </>
  )
}
