import { useId } from 'react'
import { useTranslation } from 'react-i18next'
import type { TaskSubtasksProps } from '../../types'
import { AddSubtaskForm } from '../add-subtask-form'
import { SubtaskRow } from '../subtask-row'
import styles from './task-subtasks.module.css'

export function TaskSubtasks(props: TaskSubtasksProps) {
  const { task, projectKey, subtasks, statuses, canAdd } = props

  const { t } = useTranslation()

  const headingId = useId()

  const { done, total } = task.subtaskProgress

  const statusName = (statusId: string) => {
    return statuses.find(({ id }) => id === statusId)?.name ?? ''
  }

  return (
    <section aria-labelledby={headingId} className={styles.subtasks}>
      <div className={styles.header}>
        <h3 id={headingId} className={styles.title}>
          {t('tasks.subtasks.title')}
        </h3>
        {total > 0 && (
          <span className={styles.progress}>
            {t('tasks.subtasks.progress', { done, total })}
          </span>
        )}
      </div>
      {subtasks.length > 0 && (
        <ul aria-labelledby={headingId} className={styles.list}>
          {subtasks.map((subtask) => (
            <SubtaskRow
              key={subtask.id}
              subtask={subtask}
              projectKey={projectKey}
              statusName={statusName(subtask.statusId)}
            />
          ))}
        </ul>
      )}
      {canAdd && (
        <AddSubtaskForm task={task} projectKey={projectKey} statuses={statuses} />
      )}
    </section>
  )
}
