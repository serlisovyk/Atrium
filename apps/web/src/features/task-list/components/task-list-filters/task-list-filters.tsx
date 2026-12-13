import { useTranslation } from 'react-i18next'
import { MultiSelectField } from '@atrium/ui'
import { ListFilters } from '@shared/filters'
import { useTaskListFilters } from '../../hooks'
import type { TaskListFiltersProps } from '../../types'

export function TaskListFilters({ projectKey, hasSprints }: TaskListFiltersProps) {
  const { t } = useTranslation()

  const { text, setText, fields, chips, changeFilter, resetFilters } =
    useTaskListFilters(projectKey, hasSprints)

  return (
    <ListFilters
      text={text}
      chips={chips}
      onTextChange={setText}
      onReset={resetFilters}
    >
      {fields.map(({ field, label, options, value }) => (
        <MultiSelectField
          key={field}
          label={label}
          options={options}
          value={value}
          emptyText={t('common.filters.empty')}
          removeText={(name) => t('common.filters.remove', { name })}
          onChange={(values) => changeFilter(field, values)}
        />
      ))}
    </ListFilters>
  )
}
