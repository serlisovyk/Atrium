import { useTranslation } from 'react-i18next'
import { TASK_LIST_COLUMNS } from '../../constants'
import { useTaskListSort } from '../../hooks'
import type { TaskTableProps } from '../../types'
import { TaskTableHeader } from '../task-table-header'
import { TaskTableRow } from '../task-table-row'
import styles from './task-table.module.css'

export function TaskTable({ rows, projectKey }: TaskTableProps) {
  const { t } = useTranslation()

  const { sort, direction, toggleSort } = useTaskListSort()

  return (
    <div className={styles.wrapper}>
      <table aria-label={t('taskList.tasks')} className={styles.table}>
        <thead>
          <tr>
            {TASK_LIST_COLUMNS.map((column) => (
              <TaskTableHeader
                key={column.id}
                column={column}
                sort={sort}
                direction={direction}
                onSort={toggleSort}
              />
            ))}
          </tr>
        </thead>
        <tbody>
          {rows.map((row) => (
            <TaskTableRow key={row.task.id} row={row} projectKey={projectKey} />
          ))}
        </tbody>
      </table>
    </div>
  )
}
