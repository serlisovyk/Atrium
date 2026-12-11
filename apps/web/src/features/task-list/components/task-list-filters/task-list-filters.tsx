import { useTranslation } from 'react-i18next'
import { Button, MultiSelectField, TextField } from '@atrium/ui'
import { useTaskListFilters } from '../../hooks'
import type { TaskListFiltersProps } from '../../types'
import styles from './task-list-filters.module.css'

export function TaskListFilters({ projectKey, hasSprints }: TaskListFiltersProps) {
  const { t } = useTranslation()

  const {
    text,
    setText,
    fields,
    options,
    isFiltered,
    valueOf,
    changeFilter,
    resetFilters,
  } = useTaskListFilters(projectKey, hasSprints)

  return (
    <div className={styles.filters}>
      <TextField
        type="search"
        className={styles.search}
        label={t('taskList.filters.search')}
        value={text}
        onChange={(event) => setText(event.target.value)}
      />
      {fields.map(({ field, labelKey }) => (
        <MultiSelectField
          key={field}
          label={t(labelKey)}
          options={options[field]}
          value={valueOf(field)}
          emptyText={t('taskList.filters.empty')}
          removeText={(name) => t('taskList.filters.remove', { name })}
          onChange={(values) => changeFilter(field, values)}
        />
      ))}
      <Button
        type="button"
        variant="ghost"
        className={styles.reset}
        disabled={!isFiltered}
        onClick={resetFilters}
      >
        {t('taskList.filters.reset')}
      </Button>
    </div>
  )
}
