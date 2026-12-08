import type { StatusListProps } from '../../types'
import { StatusRow } from '../status-row'
import styles from './status-list.module.css'

export function StatusList({ statuses }: StatusListProps) {
  return (
    <ul className={styles.list}>
      {statuses.map((status) => (
        <StatusRow key={status.id} status={status} />
      ))}
    </ul>
  )
}
