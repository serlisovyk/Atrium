import { useTranslation } from 'react-i18next'
import { TextField } from '@atrium/ui'
import { useTaskListFilters } from '../../hooks'
import type { TaskListFiltersProps } from '../../types'
import { TaskListFilterChips } from '../task-list-filter-chips'
import { TaskListFiltersPanel } from '../task-list-filters-panel'
import styles from './task-list-filters.module.css'

export function TaskListFilters({ projectKey, hasSprints }: TaskListFiltersProps) {
  const { t } = useTranslation()

  const { text, setText, fields, chips, changeFilter, removeFilter, resetFilters } =
    useTaskListFilters(projectKey, hasSprints)

  return (
    <div className={styles.filters}>
      <div className={styles.toolbar}>
        <TextField
          type="search"
          className={styles.search}
          label={t('taskList.filters.search')}
          value={text}
          onChange={(event) => setText(event.target.value)}
        />
        <TaskListFiltersPanel
          fields={fields}
          activeCount={chips.length}
          onChange={changeFilter}
        />
      </div>
      <TaskListFilterChips
        chips={chips}
        onRemove={removeFilter}
        onReset={resetFilters}
      />
    </div>
  )
}
