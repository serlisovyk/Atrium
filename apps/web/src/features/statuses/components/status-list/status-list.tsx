import { FormError } from '@shared/forms'
import { useMoveStatus } from '../../hooks'
import type { StatusListProps } from '../../types'
import { StatusRow } from '../status-row'
import styles from './status-list.module.css'

export function StatusList({ statuses, isReadOnly }: StatusListProps) {
  const { moveUp, moveDown, isError } = useMoveStatus(statuses)

  const lastIndex = statuses.length - 1

  return (
    <>
      {isError && <FormError kind="GENERAL" />}
      <ul className={styles.list}>
        {statuses.map((status, index) => (
          <StatusRow
            key={status.id}
            status={status}
            isReadOnly={isReadOnly}
            isFirst={index === 0}
            isLast={index === lastIndex}
            onMoveUp={() => moveUp(index)}
            onMoveDown={() => moveDown(index)}
          />
        ))}
      </ul>
    </>
  )
}
