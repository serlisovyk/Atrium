import { useTranslation } from 'react-i18next'
import type { TaskCardsProps } from '../../types'
import { TaskCard } from '../task-card'
import { TaskCardsSort } from '../task-cards-sort'
import styles from './task-cards.module.css'

export function TaskCards({ rows, projectKey }: TaskCardsProps) {
  const { t } = useTranslation()

  return (
    <div className={styles.cards}>
      <TaskCardsSort />
      <ul aria-label={t('taskList.tasks')} className={styles.list}>
        {rows.map((row) => (
          <TaskCard key={row.task.id} row={row} projectKey={projectKey} />
        ))}
      </ul>
    </div>
  )
}
