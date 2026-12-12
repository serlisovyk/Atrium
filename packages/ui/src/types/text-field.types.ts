import type { ComponentPropsWithRef, ReactNode } from 'react'

export interface TextFieldProps extends ComponentPropsWithRef<'input'> {
  label: string
  hint?: string
  error?: string
  action?: ReactNode
  variant?: 'title'
}
