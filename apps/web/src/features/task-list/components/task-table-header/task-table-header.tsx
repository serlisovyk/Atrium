import { ChevronsUpDown } from 'lucide-react'
import { useTranslation } from 'react-i18next'
import { ICON_STROKE_WIDTH } from '@atrium/ui'
import { SORT_ICONS } from '../../constants'
import type { TaskTableHeaderProps } from '../../types'
import { getAriaSort } from '../../utils'
import styles from './task-table-header.module.css'

export function TaskTableHeader(props: TaskTableHeaderProps) {
  const { column, sort, direction, onSort } = props

  const { t } = useTranslation()

  const { labelKey, sort: columnSort } = column

  if (columnSort === undefined) {
    return (
      <th scope="col" className={styles.header}>
        {t(labelKey)}
      </th>
    )
  }

  const ariaSort = getAriaSort(sort === columnSort, direction)

  const Icon = ariaSort ? SORT_ICONS[ariaSort] : ChevronsUpDown

  return (
    <th scope="col" className={styles.header} aria-sort={ariaSort}>
      <button
        type="button"
        className={styles.button}
        data-sorted={ariaSort !== undefined}
        onClick={() => onSort(columnSort)}
      >
        {t(labelKey)}
        <Icon
          className={styles.icon}
          strokeWidth={ICON_STROKE_WIDTH}
          aria-hidden="true"
        />
      </button>
    </th>
  )
}
