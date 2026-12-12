export interface ComboboxFieldOption {
  value: string
  label: string
}

export interface ComboboxFieldProps {
  label: string
  options: readonly ComboboxFieldOption[]
  value: string
  onChange: (value: string) => void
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
