import type { KeyboardEvent } from 'react'

export interface ComboboxFieldOption {
  value: string
  label: string
}

export interface ComboboxFieldProps {
  label: string
  options: readonly ComboboxFieldOption[]
  value: string
  onChange: (value: string) => void
  onChoose?: (option: ComboboxFieldOption) => void
  onKeyDown?: (event: KeyboardEvent<HTMLInputElement>) => void
  placeholder?: string
  hint?: string
  error?: string
  disabled?: boolean
  isAutoFocus?: boolean
  describedBy?: string
  className?: string
  inputRef?: (node: HTMLInputElement | null) => void
  onBlur?: () => void
}
