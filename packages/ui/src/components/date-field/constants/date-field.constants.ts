import { flip, offset, type ComputePositionConfig } from '@floating-ui/dom'
import { fitToWindow } from '@ui/utils/fit-to-window'
import { POPOVER_OFFSET } from '@ui/utils/place-popover/constants'

export const DAYS_IN_WEEK = 7

export const WEEKS_IN_GRID = 6

const CALENDAR_EDGE_PADDING = 8

export const FIRST_MONDAY = '2024-01-01'

export const CALENDAR_OPTIONS: Partial<ComputePositionConfig> = {
  placement: 'bottom-start',
  strategy: 'fixed',
  middleware: [
    offset(POPOVER_OFFSET),
    flip(),
    ...fitToWindow(CALENDAR_EDGE_PADDING),
  ],
}

export const DAY_FORMAT: Intl.DateTimeFormatOptions = {
  day: 'numeric',
  month: 'short',
  year: 'numeric',
}

export const MONTH_FORMAT: Intl.DateTimeFormatOptions = {
  month: 'long',
  year: 'numeric',
}

export const DAY_NUMBER_FORMAT: Intl.DateTimeFormatOptions = { day: 'numeric' }

export const FULL_DAY_FORMAT: Intl.DateTimeFormatOptions = {
  weekday: 'long',
  day: 'numeric',
  month: 'long',
  year: 'numeric',
}

export const CURSOR_DAY_SELECTOR = '[data-cursor="true"]'

export const OPEN_STATE = 'open'

export const OPENING_KEY = 'ArrowDown'

export const SELECT_KEYS = ['Enter', ' ']
