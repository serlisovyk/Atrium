import type { ComponentPropsWithRef, ReactElement } from 'react'

export interface SelectFieldOption {
  value: string
  label: string
}

export interface SelectFieldProps extends Omit<
  ComponentPropsWithRef<'select'>,
  'children'
> {
  label: string
  options: readonly SelectFieldOption[]
  hint?: string | ReactElement
  error?: string
}
