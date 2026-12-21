import type { ReactNode } from 'react'

export interface CheckboxGridLine {
  value: string
  label: string
}

export interface CheckboxGridProps {
  label: string
  rows: readonly CheckboxGridLine[]
  columns: readonly CheckboxGridLine[]
  value: readonly string[]
  hint?: string
  error?: string
  action?: ReactNode
  describedBy?: string
  isDisabled?: boolean
  onChange: (value: string[]) => void
  onBlur?: () => void
}
