import type { ReactElement } from 'react'

export type DateQuickAction = 'today' | 'tomorrow' | 'nextMonday' | 'inOneWeek'

export interface DateFieldLabels {
  today: string
  tomorrow: string
  nextMonday: string
  inOneWeek: string
  clear: string
  previousMonth: string
  nextMonth: string
}

export interface DateFieldProps {
  label: string
  value: string
  onChange: (value: string) => void
  locale: string
  labels: DateFieldLabels
  placeholder?: string
  hint?: string | ReactElement
  error?: string
  disabled?: boolean
  isAutoFocus?: boolean
  describedBy?: string
  className?: string
  buttonRef?: (node: HTMLButtonElement | null) => void
  onBlur?: () => void
}
