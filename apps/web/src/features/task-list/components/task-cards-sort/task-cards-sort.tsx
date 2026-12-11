import { useTranslation } from 'react-i18next'
import { SORT_DIRECTION } from '@atrium/shared'
import { SelectField } from '@atrium/ui'
import { TASK_LIST_COLUMNS } from '../../constants'
import { useTaskListSort } from '../../hooks'
import styles from './task-cards-sort.module.css'

export function TaskCardsSort() {
  const { t } = useTranslation()

  const { sort, direction, changeSortField, changeDirection } = useTaskListSort()

  const sortableOptions = TASK_LIST_COLUMNS.flatMap(({ sort: value, labelKey }) => {
    if (value === undefined) return []

    return [{ value, label: t(labelKey) }]
  })

  const fieldOptions = [
    { value: '', label: t('taskList.sort.default') },
    ...sortableOptions,
  ]

  const directionOptions = [
    { value: SORT_DIRECTION.ASC, label: t('taskList.sort.asc') },
    { value: SORT_DIRECTION.DESC, label: t('taskList.sort.desc') },
  ]

  return (
    <div className={styles.sort}>
      <SelectField
        label={t('taskList.sort.field')}
        options={fieldOptions}
        value={sort ?? ''}
        onChange={(event) => changeSortField(event.target.value)}
      />
      <SelectField
        label={t('taskList.sort.direction')}
        options={directionOptions}
        value={direction ?? SORT_DIRECTION.ASC}
        disabled={sort === undefined}
        onChange={(event) => changeDirection(event.target.value)}
      />
    </div>
  )
}
