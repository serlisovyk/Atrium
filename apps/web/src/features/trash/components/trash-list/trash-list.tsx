import type { TrashListProps } from '../../types'
import { TrashRow } from '../trash-row'
import styles from './trash-list.module.css'

export function TrashList({ tasks, projectKey }: TrashListProps) {
  return (
    <ul className={styles.list}>
      {tasks.map((task) => (
        <TrashRow key={task.id} task={task} projectKey={projectKey} />
      ))}
    </ul>
  )
}
