import type { UseFormRegisterReturn } from 'react-hook-form'

export interface MarkdownFieldProps {
  registration: UseFormRegisterReturn
  label: string
  hint: string | undefined
  error: string | undefined
  isDisabled: boolean
  isAutoFocus: boolean
  describedBy: string | undefined
}
