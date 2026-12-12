import type { DateFieldGridProps } from '@ui/types'
import { DAY_NUMBER_FORMAT, FULL_DAY_FORMAT } from '../constants'
import { formatDate } from '../utils'
import styles from './date-field-grid.module.css'

export function DateFieldGrid(props: DateFieldGridProps) {
  const {
    titleId,
    locale,
    weeks,
    weekdays,
    activeDay,
    selected,
    today,
    onSelect,
    onKeyDown,
  } = props

  const shownMonth = activeDay.slice(0, 7)

  return (
    <table
      role="grid"
      aria-labelledby={titleId}
      className={styles.grid}
      onKeyDown={onKeyDown}
    >
      <thead>
        <tr>
          {weekdays.map(({ short, long }) => (
            <th key={long} scope="col" aria-label={long} className={styles.weekday}>
              {short}
            </th>
          ))}
        </tr>
      </thead>
      <tbody>
        {weeks.map((week) => (
          <tr key={week[0]}>
            {week.map((day) => {
              const isCursor = day === activeDay
              const isOutside = !day.startsWith(shownMonth)

              return (
                <td
                  key={day}
                  role="gridcell"
                  aria-selected={day === selected}
                  className={styles.cell}
                >
                  <button
                    type="button"
                    tabIndex={isCursor ? 0 : -1}
                    aria-label={formatDate(day, locale, FULL_DAY_FORMAT)}
                    aria-current={day === today ? 'date' : undefined}
                    data-cursor={isCursor || undefined}
                    data-outside={isOutside || undefined}
                    className={styles.day}
                    onClick={() => onSelect(day)}
                  >
                    {formatDate(day, locale, DAY_NUMBER_FORMAT)}
                  </button>
                </td>
              )
            })}
          </tr>
        ))}
      </tbody>
    </table>
  )
}
