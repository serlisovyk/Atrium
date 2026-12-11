import type { ReactNode } from 'react'

export interface MultiSelectOption {
  value: string
  text: string
  content?: ReactNode
}

export interface MultiSelectFieldProps {
  label: string
  options: readonly MultiSelectOption[]
  value: readonly string[]
  onChange: (value: string[]) => void
  onCreate?: (text: string) => unknown
  createText?: (text: string) => string
  removeText: (text: string) => string
  emptyText: string
  limitText?: string
  placeholder?: string
  max?: number
  hint?: string
  error?: string
  disabled?: boolean
  isBusy?: boolean
  isAutoFocus?: boolean
  describedBy?: string
  inputRef?: (node: HTMLInputElement | null) => void
  onBlur?: () => void
}

export interface MultiSelectOptionRow {
  kind: 'option'
  option: MultiSelectOption
}

export interface MultiSelectCreateRow {
  kind: 'create'
  text: string
}

export type MultiSelectRow = MultiSelectOptionRow | MultiSelectCreateRow
