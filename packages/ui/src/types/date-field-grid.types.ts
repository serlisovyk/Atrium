import type { KeyboardEvent } from 'react'

export interface DateFieldWeekday {
  short: string
  long: string
}

export interface DateFieldGridProps {
  titleId: string
  locale: string
  weeks: string[][]
  weekdays: DateFieldWeekday[]
  activeDay: string
  selected: string
  today: string
  onSelect: (day: string) => void
  onKeyDown: (event: KeyboardEvent<HTMLTableElement>) => void
}
