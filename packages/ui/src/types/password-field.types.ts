import type { TextFieldProps } from './text-field.types'

export interface PasswordFieldProps extends Omit<TextFieldProps, 'type' | 'action'> {
  showLabel: string
  hideLabel: string
}
